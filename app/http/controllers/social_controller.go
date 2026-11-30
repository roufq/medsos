package controllers

import (
	"encoding/json"
	"errors"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"goravel/app/models"
	"goravel/app/repositories"
	"goravel/app/services"
	"goravel/pkg/db"
	"goravel/pkg/platform"
	"goravel/pkg/session"

	goravelhttp "github.com/goravel/framework/contracts/http"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type SocialController struct{}

func NewSocialController() *SocialController { return &SocialController{} }

func blockedBetween(first, second int64) bool {
	var count int64
	db.DB.Model(&models.UserBlock{}).Where("(blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)", first, second, second, first).Count(&count)
	return count > 0
}

func acceptedFollower(followerID, followedID int64) bool {
	var count int64
	db.DB.Model(&models.Follow{}).Where("follower_id = ? AND followed_id = ? AND status = 'accepted'", followerID, followedID).Count(&count)
	return count > 0
}

// blockedBetweenBatch resolves, in one query, which of otherIDs have a block
// relationship (either direction) with userID.
func blockedBetweenBatch(userID int64, otherIDs []int64) map[int64]bool {
	blocked := make(map[int64]bool, len(otherIDs))
	if userID == 0 || len(otherIDs) == 0 {
		return blocked
	}
	var blocks []models.UserBlock
	db.DB.Where("(blocker_id = ? AND blocked_id IN ?) OR (blocked_id = ? AND blocker_id IN ?)", userID, otherIDs, userID, otherIDs).Find(&blocks)
	for _, b := range blocks {
		if b.BlockerID == userID {
			blocked[b.BlockedID] = true
		} else {
			blocked[b.BlockerID] = true
		}
	}
	return blocked
}

// acceptedFollowingBatch resolves, in one query, which of followedIDs followerID
// accepted-follows.
func acceptedFollowingBatch(followerID int64, followedIDs []int64) map[int64]bool {
	following := make(map[int64]bool, len(followedIDs))
	if followerID == 0 || len(followedIDs) == 0 {
		return following
	}
	var follows []models.Follow
	db.DB.Where("follower_id = ? AND followed_id IN ? AND status = 'accepted'", followerID, followedIDs).Find(&follows)
	for _, f := range follows {
		following[f.FollowedID] = true
	}
	return following
}

// canViewPreloadedPost mirrors canViewPost but reuses an already-preloaded
// post.User and batched block/follow maps instead of issuing new queries per post.
func canViewPreloadedPost(viewerID int64, post *models.Post, blocked, following map[int64]bool) bool {
	if post.RepostOfID != nil && !canViewPost(viewerID, post) {
		return false
	}
	if post.User.ID == 0 || post.User.AccountStatus != "active" {
		return false
	}
	if viewerID > 0 && blocked[post.UserID] {
		return false
	}
	if viewerID == post.UserID {
		return true
	}
	if post.User.IsPrivate || post.Visibility == "followers" {
		return viewerID > 0 && following[post.UserID]
	}
	return post.Visibility == "public" || post.Visibility == ""
}

func canViewPost(viewerID int64, post *models.Post) bool {
	if post == nil || post.DeletedAt.Valid {
		return false
	}
	if post.RepostOfID != nil {
		var orig models.Post
		if db.DB.First(&orig, *post.RepostOfID).Error != nil || !canViewPost(viewerID, &orig) || !canViewPost(0, &orig) {
			return false
		}
	}
	var author models.User
	if db.DB.First(&author, post.UserID).Error != nil || author.AccountStatus != "active" {
		return false
	}
	if viewerID > 0 && blockedBetween(viewerID, post.UserID) {
		return false
	}
	if viewerID == post.UserID {
		return true
	}
	if author.IsPrivate || post.Visibility == "followers" {
		return viewerID > 0 && acceptedFollower(viewerID, post.UserID)
	}
	return post.Visibility == "public" || post.Visibility == ""
}

// resolveInteractivePost validates visibility and unwraps pure reposts (repost without commentary)
// so likes, comments, saves, shares, and views always target the root original post.
func resolveInteractivePost(viewerID, postID int64) (int64, models.Post, bool) {
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(viewerID, &post) {
		return 0, models.Post{}, false
	}
	if post.RepostOfID != nil && (post.Content == nil || strings.TrimSpace(*post.Content) == "") {
		var orig models.Post
		if db.DB.First(&orig, *post.RepostOfID).Error != nil || !canViewPost(viewerID, &orig) {
			return 0, models.Post{}, false
		}
		return orig.ID, orig, true
	}
	return post.ID, post, true
}

func notifyAdmins(actorID int64) {
	settings, e := platform.Settings()
	if e != nil || !settings.AdminNotifications {
		return
	}
	admins := []models.User{}
	if db.DB.Where("role = ? AND account_status = ?", models.RoleAdmin, "active").Find(&admins).Error == nil {
		for _, admin := range admins {
			notifyUser(admin.ID, actorID, "report", "moderation", 0, "New report awaits administrator review")
		}
	}
}

func notifyUser(userID, actorID int64, kind, entityType string, entityID int64, message string) {
	if userID == actorID {
		return
	}
	actor, entity := actorID, entityID
	_ = db.DB.Create(&models.Notification{UserID: userID, ActorID: &actor, Type: kind, EntityType: entityType, EntityID: &entity, Message: message}).Error
}

var (
	errFollowBlocked  = errors.New("follow is not allowed")
	errFollowNotFound = errors.New("user not found")
)

// followUser centralizes the follow-request logic shared by the legacy
// /users/{id}/follow endpoint (SocialController.Follow) and the
// /network/request endpoint (NetworkController.SendRequest): the blocked
// check, target lookup, private/pending-vs-accepted decision, and the
// same-status dedup used to decide whether to send a notification. Keeping
// this in one place means a future change to follow semantics only needs to
// happen once.
func followUser(followerID, followedID int64) (status string, isNew bool, err error) {
	if blockedBetween(followerID, followedID) {
		return "", false, errFollowBlocked
	}
	var target models.User
	if db.DB.First(&target, followedID).Error != nil || target.AccountStatus != "active" {
		return "", false, errFollowNotFound
	}
	status = "accepted"
	if target.IsPrivate {
		status = "pending"
	}
	var existing models.Follow
	hadSameStatus := db.DB.Where("follower_id = ? AND followed_id = ? AND status = ?", followerID, followedID, status).First(&existing).Error == nil
	follow := models.Follow{FollowerID: followerID, FollowedID: followedID, Status: status}
	if err := db.DB.Clauses(clause.OnConflict{Columns: []clause.Column{{Name: "follower_id"}, {Name: "followed_id"}}, DoUpdates: clause.AssignmentColumns([]string{"status"})}).Create(&follow).Error; err != nil {
		return "", false, err
	}
	return status, !hadSameStatus, nil
}

func notifyFollow(followedID, followerID int64, status string) {
	message := "Someone followed you"
	if status == "pending" {
		message = "Someone requested to follow you"
	}
	notifyUser(followedID, followerID, "follow", "user", followerID, message)
}

func (h *SocialController) Follow(c goravelhttp.Context) goravelhttp.Response {
	followerID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	followedID, err := routeID(c, "id")
	if err != nil || followedID == followerID {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	status, isNew, err := followUser(followerID, followedID)
	switch {
	case errors.Is(err, errFollowBlocked):
		return c.Response().Json(403, goravelhttp.Json{"error": "follow is not allowed"})
	case errors.Is(err, errFollowNotFound):
		return c.Response().Json(404, goravelhttp.Json{"error": "user not found"})
	case err != nil:
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to follow user"})
	}
	if isNew {
		notifyFollow(followedID, followerID, status)
	}
	return c.Response().Json(200, goravelhttp.Json{"status": status})
}

func (h *SocialController) Unfollow(c goravelhttp.Context) goravelhttp.Response {
	followerID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	followedID, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	db.DB.Where("follower_id = ? AND followed_id = ?", followerID, followedID).Delete(&models.Follow{})
	return c.Response().Json(200, goravelhttp.Json{"message": "unfollowed"})
}

func (h *SocialController) Followers(c goravelhttp.Context) goravelhttp.Response {
	viewerID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	targetID, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	return h.followList(c, viewerID, targetID, true)
}

func (h *SocialController) Following(c goravelhttp.Context) goravelhttp.Response {
	viewerID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	targetID, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	return h.followList(c, viewerID, targetID, false)
}

func (h *SocialController) followList(c goravelhttp.Context, viewerID, targetID int64, followers bool) goravelhttp.Response {
	var target models.User
	if db.DB.First(&target, targetID).Error != nil || target.AccountStatus != "active" {
		return c.Response().Json(404, goravelhttp.Json{"error": "user not found"})
	}
	if blockedBetween(viewerID, targetID) || (target.IsPrivate && viewerID != targetID && !acceptedFollower(viewerID, targetID)) {
		return c.Response().Json(403, goravelhttp.Json{"error": "profile is private"})
	}
	term := strings.TrimSpace(c.Request().Query("q", ""))
	var users []models.User
	query := db.DB.Table("users").Where("users.account_status = 'active' AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = ? AND b.blocked_id = users.id) OR (b.blocker_id = users.id AND b.blocked_id = ?))", viewerID, viewerID)
	if followers {
		query = query.Joins("JOIN follows ON follows.follower_id = users.id").Where("follows.followed_id = ? AND follows.status = 'accepted'", targetID)
	} else {
		query = query.Joins("JOIN follows ON follows.followed_id = users.id").Where("follows.follower_id = ? AND follows.status = 'accepted'", targetID)
	}
	if term != "" {
		like := "%" + term + "%"
		query = query.Where("users.name LIKE ? OR users.username LIKE ?", like, like)
	}
	if err := query.Order("users.name").Limit(100).Scan(&users).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load users"})
	}
	return c.Response().Json(200, publicUsers(users))
}

func publicUsers(users []models.User) []models.User {
	for i := range users {
		users[i].HidePrivateData()
	}
	return users
}

func (h *SocialController) ToggleSave(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	postID, post, ok := resolveInteractivePost(userID, postID)
	if !ok {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	var saved models.SavedPost
	if db.DB.Where("user_id = ? AND post_id = ?", userID, postID).First(&saved).Error == nil {
		db.DB.Delete(&saved)
		return c.Response().Json(200, goravelhttp.Json{"saved": false})
	}
	if err := db.DB.Create(&models.SavedPost{UserID: userID, PostID: postID}).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to save post"})
	}
	return c.Response().Json(200, goravelhttp.Json{"saved": true})
}

func (h *SocialController) SavedPosts(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	var posts []models.Post
	err = db.DB.Model(&models.Post{}).Joins("JOIN saved_posts ON saved_posts.post_id = posts.id").Where("saved_posts.user_id = ?", userID).Order("saved_posts.id desc").Limit(100).Find(&posts).Error
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load saved posts"})
	}
	authorIDs := make([]int64, len(posts))
	for i := range posts {
		authorIDs[i] = posts[i].UserID
	}
	blocked := blockedBetweenBatch(userID, authorIDs)
	following := acceptedFollowingBatch(userID, authorIDs)
	ids := make([]int64, 0, len(posts))
	for i := range posts {
		if canViewPreloadedPost(userID, &posts[i], blocked, following) {
			ids = append(ids, posts[i].ID)
		}
	}
	visible, err := postsWithCounters.GetManyForViewer(userID, ids)
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load saved posts"})
	}
	return c.Response().Json(200, visible)
}

func (h *SocialController) Repost(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	originalID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var original models.Post
	if db.DB.First(&original, originalID).Error != nil || !canViewPost(userID, &original) || !canViewPost(0, &original) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	var input struct {
		Commentary string `json:"commentary"`
	}
	_ = c.Request().Bind(&input)
	commentary := strings.TrimSpace(input.Commentary)
	if len(commentary) > 2000 {
		return c.Response().Json(400, goravelhttp.Json{"error": "commentary is too long"})
	}
	title := "Repost"
	if original.Title != nil {
		title = "Repost: " + *original.Title
		if utf8.RuneCountInString(title) > 100 {
			title = string([]rune(title)[:100])
		}
	}
	if original.RepostOfID != nil {
		originalID = *original.RepostOfID
		_ = db.DB.First(&original, originalID).Error
	}
	if commentary == "" {
		var existing models.Post
		if db.DB.Where("user_id = ? AND repost_of_id = ? AND (content IS NULL OR content = '')", userID, originalID).First(&existing).Error == nil {
			if loaded, err := postsWithCounters.GetForViewer(userID, existing.ID); err == nil {
				return c.Response().Json(200, loaded)
			}
		}
	}
	repost := models.Post{UserID: userID, Title: &title, Content: &commentary, PostType: models.PostTypeText, Visibility: "public", RepostOfID: &originalID}
	if err := db.DB.Create(&repost).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to repost"})
	}
	notifyUser(original.UserID, userID, "repost", "post", originalID, "Someone reposted your post")
	if loaded, err := postsWithCounters.GetForViewer(userID, repost.ID); err == nil {
		return c.Response().Json(201, loaded)
	}
	db.DB.Preload("User").Preload("OriginalPost.User").Preload("OriginalPost.Media").Preload("OriginalPost.Shop").Preload("OriginalPost.Link").First(&repost, repost.ID)
	repost.User.HidePrivateData()
	if repost.OriginalPost != nil {
		repost.OriginalPost.User.HidePrivateData()
	}
	return c.Response().Json(201, repost)
}

func (h *SocialController) PublicComments(c goravelhttp.Context) goravelhttp.Response {
	return h.loadCommentsForViewer(c, 0)
}

func (h *SocialController) Comments(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	return h.loadCommentsForViewer(c, userID)
}

func (h *SocialController) loadCommentsForViewer(c goravelhttp.Context, userID int64) goravelhttp.Response {
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	postID, post, ok := resolveInteractivePost(userID, postID)
	if !ok {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	limit, limitErr := strconv.Atoi(c.Request().Query("limit", "50"))
	beforeID, beforeErr := strconv.ParseInt(c.Request().Query("before_id", "0"), 10, 64)
	if limitErr != nil || limit < 1 || limit > 100 || beforeErr != nil || beforeID < 0 {
		return c.Response().Json(400, goravelhttp.Json{"error": "limit must be 1-100 and before_id must be a positive ID"})
	}
	comments := make([]models.PostComment, 0)
	query := db.DB.Where("post_id = ? AND parent_id IS NULL", postID)
	if beforeID > 0 {
		query = query.Where("id < ?", beforeID)
	}
	if err := query.Preload("User").Preload("Replies", func(tx *gorm.DB) *gorm.DB { return tx.Order("id").Limit(50) }).Preload("Replies.User").Order("id desc").Limit(limit).Find(&comments).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load comments"})
	}
	// Query is `id desc` so before_id cursoring walks backward in time, but
	// replies are preloaded oldest-first - reverse to chronological order here
	// so top-level comments and their replies read consistently.
	for left, right := 0, len(comments)-1; left < right; left, right = left+1, right-1 {
		comments[left], comments[right] = comments[right], comments[left]
	}
	hasMore := len(comments) == limit
	for i := range comments {
		if comments[i].User != nil {
			comments[i].User.HidePrivateData()
		}
		for j := range comments[i].Replies {
			if comments[i].Replies[j].User != nil {
				comments[i].Replies[j].User.HidePrivateData()
			}
		}
	}
	return c.Response().Json(200, goravelhttp.Json{"comments": comments, "has_more": hasMore})
}

func (h *SocialController) ReplyComment(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var input struct {
		Content  string `json:"content"`
		ParentID int64  `json:"parent_id"`
	}
	if c.Request().Bind(&input) != nil || strings.TrimSpace(input.Content) == "" || len(input.Content) > 5000 {
		return c.Response().Json(400, goravelhttp.Json{"error": "content and parent_id are required"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	postID, post, ok := resolveInteractivePost(userID, postID)
	if !ok {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	var parent models.PostComment
	if db.DB.Where("id = ? AND post_id = ?", input.ParentID, postID).First(&parent).Error != nil {
		return c.Response().Json(404, goravelhttp.Json{"error": "parent comment not found"})
	}
	parentID := parent.ID
	if parent.ParentID != nil {
		parentID = *parent.ParentID
	}
	comment := models.PostComment{PostID: postID, UserID: userID, ParentID: &parentID, Content: strings.TrimSpace(input.Content)}
	if db.DB.Create(&comment).Error != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to reply"})
	}
	notifyUser(parent.UserID, userID, "comment_reply", "post", postID, "Someone replied to your comment")
	if post.UserID != parent.UserID {
		notifyUser(post.UserID, userID, "comment", "post", postID, "Someone commented on your post")
	}
	services.NotifyCommentMentions(userID, postID, comment.Content)
	db.DB.Preload("User").First(&comment, comment.ID)
	if comment.User != nil {
		comment.User.HidePrivateData()
	}
	return c.Response().Json(201, comment)
}

func (h *SocialController) EditComment(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	commentID, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid comment"})
	}
	var input struct {
		Content string `json:"content"`
	}
	if c.Request().Bind(&input) != nil || strings.TrimSpace(input.Content) == "" || len(input.Content) > 5000 {
		return c.Response().Json(400, goravelhttp.Json{"error": "content must contain 1-5000 characters"})
	}
	var existingComment models.PostComment
	var commentPost models.Post
	if db.DB.First(&existingComment, "id = ? AND user_id = ?", commentID, userID).Error != nil || db.DB.First(&commentPost, existingComment.PostID).Error != nil || !canViewPost(userID, &commentPost) {
		return c.Response().Json(404, goravelhttp.Json{"error": "comment not found"})
	}
	result := db.DB.Model(&models.PostComment{}).Where("id = ? AND user_id = ?", commentID, userID).Update("content", strings.TrimSpace(input.Content))
	if result.RowsAffected == 0 {
		return c.Response().Json(404, goravelhttp.Json{"error": "comment not found"})
	}
	return c.Response().Json(200, goravelhttp.Json{"message": "comment updated"})
}

func (h *SocialController) DeleteComment(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	commentID, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid comment"})
	}
	var comment models.PostComment
	if db.DB.First(&comment, commentID).Error != nil {
		return c.Response().Json(404, goravelhttp.Json{"error": "comment not found"})
	}
	var post models.Post
	db.DB.First(&post, comment.PostID)
	if comment.UserID != userID && post.UserID != userID {
		return c.Response().Json(403, goravelhttp.Json{"error": "forbidden"})
	}
	res := db.DB.Where("id = ? OR parent_id = ?", comment.ID, comment.ID).Delete(&models.PostComment{})
	return c.Response().Json(200, goravelhttp.Json{"message": "comment deleted", "deleted_count": res.RowsAffected})

}

var shareChannels = map[string]bool{"message": true, "facebook": true, "x": true, "threads": true, "linkedin": true, "instagram": true, "telegram": true, "tiktok": true, "whatsapp": true, "pinterest": true, "copy": true, "embed": true}

var shareMessages = repositories.NewMessageRepository()

// postsWithCounters reloads already-authorized posts with like/comment/view
// counters and the viewer's liked/saved flags.
var postsWithCounters = repositories.NewPostRepository()

// Share records a share and returns the public link plus a share-intent URL
// for the chosen platform. Channel "message" sends the link as a direct
// message to recipient_id.
func (h *SocialController) Share(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var input struct {
		Channel     string `json:"channel"`
		RecipientID int64  `json:"recipient_id"`
		Message     string `json:"message"`
		PrepareOnly bool   `json:"prepare_only"`
	}
	if c.Request().Bind(&input) != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid share request"})
	}
	input.Channel = strings.ToLower(strings.TrimSpace(input.Channel))
	if !shareChannels[input.Channel] {
		return c.Response().Json(400, goravelhttp.Json{"error": "unsupported share channel"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	postID, post, ok := resolveInteractivePost(userID, postID)
	if !ok {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	title := ""
	if post.Title != nil {
		title = *post.Title
	}
	links := shareLinks(postID, title)
	if input.PrepareOnly {
		if input.Channel == "message" {
			return c.Response().Json(400, goravelhttp.Json{"error": "message preparation is not supported"})
		}
		return c.Response().Json(200, goravelhttp.Json{"prepared": true, "share_url": publicPostURL(postID), "intent_url": links[input.Channel], "channel": input.Channel})
	}
	if input.Channel == "message" {
		if input.RecipientID <= 0 || input.RecipientID == userID {
			return c.Response().Json(400, goravelhttp.Json{"error": "recipient_id is required"})
		}
		var recipient models.User
		if db.DB.First(&recipient, input.RecipientID).Error != nil || recipient.AccountStatus != "active" {
			return c.Response().Json(404, goravelhttp.Json{"error": "recipient not found"})
		}
		// The recipient must be allowed to see the post, and must not be blocked.
		if blockedBetween(userID, input.RecipientID) || !canViewPost(input.RecipientID, &post) {
			return c.Response().Json(403, goravelhttp.Json{"error": "this post cannot be shared with that user"})
		}
		note := strings.TrimSpace(input.Message)
		if len(note) > 1000 {
			return c.Response().Json(400, goravelhttp.Json{"error": "message is too long"})
		}
		content := strings.TrimSpace(note + " " + publicPostURL(postID))
		draft := models.Message{SenderID: userID, Content: content, MessageType: "link"}
		if post.PostType == models.PostTypeShop {
			var shop models.ShopProduct
			var media []models.PostMedia
			_ = db.DB.Where("post_id = ?", post.ID).First(&shop).Error
			_ = db.DB.Where("post_id = ? AND media_type = ?", post.ID, models.MediaTypeImage).Order("position asc, id asc").Limit(1).Find(&media).Error
			imgURL := ""
			if len(media) > 0 {
				imgURL = media[0].MediaURL
			}
			routeToken := post.PublicToken()
			metaBytes, _ := json.Marshal(map[string]any{
				"post_id": routeToken, "title": title, "price_minor": shop.PriceMinor, "currency": shop.Currency,
				"image_url": imgURL, "category": shop.Category, "condition": shop.Condition, "url": "/post/" + routeToken,
			})
			draft.MessageType = "shop"
			draft.MetadataJSON = string(metaBytes)
		} else {
			metaBytes, _ := json.Marshal(map[string]any{"title": title, "url": publicPostURL(postID)})
			draft.MetadataJSON = string(metaBytes)
		}
		if _, err := shareMessages.SendRichMessage(input.RecipientID, draft); err != nil {
			return c.Response().Json(500, goravelhttp.Json{"error": "failed to send message"})
		}
	}
	// A delivered message must not look failed because its counter could not be saved.
	if err := db.DB.Create(&models.PostShare{PostID: postID, UserID: userID, Channel: input.Channel}).Error; err != nil && input.Channel != "message" {
		return c.Response().Json(503, goravelhttp.Json{"error": "Gagal mencatat pembagian postingan"})
	}
	notifyUser(post.UserID, userID, "share", "post", postID, "Someone shared your post")
	var sharesCount int64
	db.DB.Model(&models.PostShare{}).Where("post_id = ?", postID).Count(&sharesCount)
	return c.Response().Json(200, goravelhttp.Json{"share_url": publicPostURL(postID), "intent_url": links[input.Channel], "links": links, "channel": input.Channel, "shares_count": sharesCount})
}

func (h *SocialController) Report(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var input struct {
		Reason  string `json:"reason"`
		Details string `json:"details"`
	}
	if c.Request().Bind(&input) != nil || strings.TrimSpace(input.Reason) == "" || len(input.Reason) > 100 || len(input.Details) > 5000 {
		return c.Response().Json(400, goravelhttp.Json{"error": "valid reason is required"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	if post.UserID == userID {
		return c.Response().Json(400, goravelhttp.Json{"error": "you cannot report your own post"})
	}
	report := models.PostReport{PostID: postID, ReporterID: userID, Reason: strings.TrimSpace(input.Reason), Details: strings.TrimSpace(input.Details), Status: "pending"}
	if err := db.DB.Create(&report).Error; err != nil {
		return c.Response().Json(409, goravelhttp.Json{"error": "post was already reported"})
	}
	notifyAdmins(userID)
	return c.Response().Json(201, report)
}

func (h *SocialController) RecordView(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	postID, err := routePostID(c)
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid post"})
	}
	var post models.Post
	if db.DB.First(&post, postID).Error != nil || !canViewPost(userID, &post) {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	postID, post, ok := resolveInteractivePost(userID, postID)
	if !ok {
		return c.Response().Json(404, goravelhttp.Json{"error": "post not found"})
	}
	db.DB.Clauses(clause.OnConflict{DoNothing: true}).Create(&models.PostView{PostID: postID, UserID: userID})
	var count int64
	db.DB.Model(&models.PostView{}).Where("post_id = ?", postID).Count(&count)
	return c.Response().Json(200, goravelhttp.Json{"views_count": count})
}

func (h *SocialController) Notifications(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	items := make([]models.Notification, 0)
	if err := db.DB.Table("notifications").
		Select("notifications.*, COALESCE(posts.public_hash, comment_posts.public_hash) AS entity_hash").
		Joins("LEFT JOIN posts ON notifications.entity_type = 'post' AND posts.id = notifications.entity_id").
		Joins("LEFT JOIN post_comments ON notifications.entity_type = 'comment' AND post_comments.id = notifications.entity_id").
		Joins("LEFT JOIN posts AS comment_posts ON comment_posts.id = post_comments.post_id").
		Where("notifications.user_id = ?", userID).
		Where("notifications.entity_type <> 'conversation' OR NOT EXISTS (SELECT 1 FROM conversation_settings WHERE conversation_settings.user_id = notifications.user_id AND conversation_settings.peer_id = notifications.actor_id AND conversation_settings.muted = ?)", true).
		Preload("Actor").Order("notifications.created_at desc").Limit(50).Find(&items).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load notifications"})
	}
	for i := range items {
		if items[i].Actor != nil {
			items[i].Actor.HidePrivateData()
		}
	}
	return c.Response().Json(200, items)
}

func (h *SocialController) ReadNotification(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	id, err := routeID(c, "id")
	if err != nil {
		if strings.EqualFold(c.Request().Route("id"), "all") {
			db.DB.Model(&models.Notification{}).Where("user_id = ? AND read_at IS NULL", userID).Update("read_at", time.Now())
			return c.Response().Json(200, goravelhttp.Json{"message": "all notifications read"})
		}
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid notification"})
	}
	now := time.Now()
	result := db.DB.Model(&models.Notification{}).Where("id = ? AND user_id = ?", id, userID).Update("read_at", now)
	if result.RowsAffected == 0 {
		return c.Response().Json(404, goravelhttp.Json{"error": "notification not found"})
	}
	return c.Response().Json(200, goravelhttp.Json{"message": "notification read"})
}

func (h *SocialController) Search(c goravelhttp.Context) goravelhttp.Response {
	userID, err := authenticatedUserID(c)
	if err != nil {
		return c.Response().Json(401, goravelhttp.Json{"error": "Unauthorized"})
	}
	term := strings.TrimSpace(c.Request().Query("q", ""))
	if utf8.RuneCountInString(term) < 1 || utf8.RuneCountInString(term) > 100 {
		return c.Response().Json(400, goravelhttp.Json{"error": "q must contain 1-100 characters"})
	}
	limit, err1 := strconv.Atoi(c.Request().Query("limit", "50"))
	offset, err2 := strconv.Atoi(c.Request().Query("offset", "0"))
	if err1 != nil || err2 != nil || limit < 1 || limit > 200 || offset < 0 || offset > 10000 {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid pagination"})
	}
	like := "%" + term + "%"
	tag := strings.TrimPrefix(strings.ToLower(term), "#")
	users := make([]models.User, 0)
	jobs := make([]models.JobPosting, 0)
	var accessibleUsers []models.User

	if offset == 0 {
		if err := db.DB.Where("id <> ? AND account_status = 'active' AND (name LIKE ? OR username LIKE ? OR title LIKE ? OR company LIKE ? OR location LIKE ?)", userID, like, like, like, like, like).
			Order("name").Limit(30).Find(&users).Error; err != nil {
			return c.Response().Json(500, goravelhttp.Json{"error": "failed to search users"})
		}
		userIDs := make([]int64, len(users))
		for i := range users {
			userIDs[i] = users[i].ID
		}
		blockedUsers := blockedBetweenBatch(userID, userIDs)
		followingUsers := acceptedFollowingBatch(userID, userIDs)
		accessibleUsers = users[:0]
		for i := range users {
			if !blockedUsers[users[i].ID] && (!users[i].IsPrivate || followingUsers[users[i].ID]) {
				accessibleUsers = append(accessibleUsers, users[i])
			}
		}
	}

	postIDs := make([]int64, 0, limit)
	if err := db.DB.Model(&models.Post{}).Distinct("posts.id").
		Joins("LEFT JOIN post_hashtags ON post_hashtags.post_id = posts.id").
		Joins("LEFT JOIN users ON users.id = posts.user_id").
		Where("posts.post_type <> ? AND (posts.repost_of_id IS NULL OR (posts.content IS NOT NULL AND posts.content <> '')) AND (posts.title LIKE ? OR posts.content LIKE ? OR posts.location LIKE ? OR post_hashtags.tag = ? OR users.name LIKE ? OR users.username LIKE ?)", models.PostTypeShop, like, like, like, tag, like, like).
		Order("posts.id desc").Limit(limit).Offset(offset).Pluck("posts.id", &postIDs).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to search posts"})
	}

	productIDs := make([]int64, 0, limit)
	if err := db.DB.Model(&models.Post{}).Distinct("posts.id").
		Joins("JOIN shop_products ON shop_products.post_id = posts.id").
		Joins("LEFT JOIN users ON users.id = posts.user_id").
		Where("posts.post_type = ? AND posts.repost_of_id IS NULL AND (posts.title LIKE ? OR posts.content LIKE ? OR shop_products.category LIKE ? OR shop_products.brand LIKE ? OR users.name LIKE ? OR users.username LIKE ?)", models.PostTypeShop, like, like, like, like, like, like).
		Order("posts.id desc").Limit(limit).Offset(offset).Pluck("posts.id", &productIDs).Error; err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to search products"})
	}

	posts, err := postsWithCounters.GetManyForViewer(userID, postIDs)
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to search posts"})
	}

	products, err := postsWithCounters.GetManyForViewer(userID, productIDs)
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to search products"})
	}

	postAuthorIDs := make([]int64, 0, len(posts)+len(products))
	for i := range posts {
		postAuthorIDs = append(postAuthorIDs, posts[i].UserID)
	}
	for i := range products {
		postAuthorIDs = append(postAuthorIDs, products[i].UserID)
	}
	blockedAuthors := blockedBetweenBatch(userID, postAuthorIDs)
	followingAuthors := acceptedFollowingBatch(userID, postAuthorIDs)

	visiblePosts := posts[:0]
	for i := range posts {
		if canViewPreloadedPost(userID, &posts[i], blockedAuthors, followingAuthors) {
			visiblePosts = append(visiblePosts, posts[i])
		}
	}

	visibleProducts := products[:0]
	for i := range products {
		if canViewPreloadedPost(userID, &products[i], blockedAuthors, followingAuthors) {
			visibleProducts = append(visibleProducts, products[i])
		}
	}

	return c.Response().Json(200, goravelhttp.Json{
		"users": publicUsers(accessibleUsers), "posts": visiblePosts,
		"jobs": jobs, "products": visibleProducts,
	})
}

type adminReportResponse struct {
	ID           int64      `json:"id"`
	PostID       int64      `json:"post_id"`
	PostHash     *string    `json:"post_hash,omitempty"`
	ReporterID   int64      `json:"reporter_id"`
	Reason       string     `json:"reason"`
	Details      string     `json:"details,omitempty"`
	Status       string     `json:"status"`
	ReviewedBy   *int64     `json:"reviewed_by,omitempty"`
	ReviewedAt   *time.Time `json:"reviewed_at,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
	PostTitle    *string    `json:"post_title,omitempty"`
	PostContent  *string    `json:"post_content,omitempty"`
	AuthorID     *int64     `json:"author_id,omitempty"`
	AuthorName   *string    `json:"author_name,omitempty"`
	AuthorAvatar *string    `json:"author_avatar,omitempty"`
	ReporterName *string    `json:"reporter_name,omitempty"`
}

func (h *SocialController) AdminReports(c goravelhttp.Context) goravelhttp.Response {
	reports := make([]adminReportResponse, 0)
	query := db.DB.Table("post_reports AS reports").
		Select(`reports.*, posts.public_hash AS post_hash, posts.title AS post_title, posts.content AS post_content,
			posts.user_id AS author_id, authors.name AS author_name,
			authors.avatar_url AS author_avatar, reporters.name AS reporter_name`).
		Joins("LEFT JOIN posts ON posts.id = reports.post_id").
		Joins("LEFT JOIN users AS authors ON authors.id = posts.user_id").
		Joins("LEFT JOIN users AS reporters ON reporters.id = reports.reporter_id").
		Order("reports.id DESC")
	if before, _ := strconv.ParseInt(c.Request().Query("before_id", "0"), 10, 64); before > 0 {
		query = query.Where("reports.id < ?", before)
	}
	err := query.Limit(200).Scan(&reports).Error
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to load reports"})
	}
	return c.Response().Json(200, reports)
}

func (h *SocialController) ReviewReport(c goravelhttp.Context) goravelhttp.Response {
	adminID, _ := authenticatedUserID(c)
	id, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid report"})
	}
	var input struct {
		Status     string `json:"status"`
		DeletePost bool   `json:"delete_post"`
	}
	if c.Request().Bind(&input) != nil || (input.Status != "resolved" && input.Status != "dismissed") || (input.DeletePost && input.Status != "resolved") {
		return c.Response().Json(400, goravelhttp.Json{"error": "status must be resolved or dismissed"})
	}
	return dbTransactionResponse(c, func(tx *gorm.DB) error {
		var report models.PostReport
		if err := tx.First(&report, id).Error; err != nil {
			return err
		}
		now := time.Now()
		if err := tx.Model(&report).Updates(map[string]any{"status": input.Status, "reviewed_by": adminID, "reviewed_at": now}).Error; err != nil {
			return err
		}
		if input.DeletePost {
			var active int64
			if err := tx.Model(&models.Post{}).Where("id = ?", report.PostID).Count(&active).Error; err != nil {
				return err
			}
			if active == 0 {
				return nil
			}
			return services.ModeratePost(tx, adminID, report.PostID, "Pelanggaran kebijakan: "+report.Reason, false)
		}
		return nil
	}, "report reviewed")
}

func (h *SocialController) AdminBlockUser(c goravelhttp.Context) goravelhttp.Response {
	id, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	var blocked int64
	err = db.DB.Transaction(func(tx *gorm.DB) error {
		result := tx.Model(&models.User{}).Where("id = ? AND role <> 'admin'", id).Update("account_status", "blocked")
		if result.Error != nil {
			return result.Error
		}
		if blocked = result.RowsAffected; blocked == 0 {
			return nil
		}
		// Revoke every token so the block takes effect immediately.
		return session.RevokeAll(tx, id)
	})
	if err != nil {
		return c.Response().Json(500, goravelhttp.Json{"error": "failed to block user"})
	}
	if blocked == 0 {
		return c.Response().Json(404, goravelhttp.Json{"error": "user not found"})
	}
	session.Invalidate(id)
	return c.Response().Json(200, goravelhttp.Json{"message": "user blocked"})
}

func (h *SocialController) AdminUnblockUser(c goravelhttp.Context) goravelhttp.Response {
	id, err := routeID(c, "id")
	if err != nil {
		return c.Response().Json(400, goravelhttp.Json{"error": "invalid user"})
	}
	result := db.DB.Model(&models.User{}).Where("id = ? AND account_status = 'blocked'", id).Update("account_status", "active")
	if result.RowsAffected == 0 {
		return c.Response().Json(404, goravelhttp.Json{"error": "blocked user not found"})
	}
	session.Invalidate(id)
	return c.Response().Json(200, goravelhttp.Json{"message": "user unblocked"})
}
