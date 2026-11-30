package controllers

import (
	"encoding/xml"
	"fmt"
	http "github.com/goravel/framework/contracts/http"
	"goravel/app/models"
	"goravel/pkg/db"
	"html"
	"net/mail"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var titleElement = regexp.MustCompile(`(?s)<title>.*?</title>`)
var descriptionElement = regexp.MustCompile(`<meta\s+name=["']description["'][^>]*>`)
var publicUsername = regexp.MustCompile(`^[A-Za-z0-9_]{3,40}$`)
var publicHashPattern = regexp.MustCompile(`^[a-fA-F0-9]{32}$`)

func publicDocumentHTML(document, title, description, canonical, image string, indexable bool) string {
	escape := html.EscapeString
	document = titleElement.ReplaceAllStringFunc(document, func(string) string { return "<title>" + escape(title) + "</title>" })
	document = descriptionElement.ReplaceAllString(document, "")
	robots := "index,follow"
	if !indexable {
		robots = "noindex,nofollow"
	}
	metaDescription := []rune(description)
	if len(metaDescription) > 320 {
		metaDescription = metaDescription[:320]
	}
	head := `<meta name="description" content="` + escape(string(metaDescription)) + `"><meta name="robots" content="` + robots + `"><meta property="og:title" content="` + escape(title) + `"><meta property="og:description" content="` + escape(string(metaDescription)) + `"><meta property="og:url" content="` + escape(canonical) + `"><meta property="og:type" content="website"><link rel="canonical" href="` + escape(canonical) + `">`
	if strings.HasPrefix(image, "https://") || strings.HasPrefix(image, "http://") || strings.HasPrefix(image, "/") {
		head += `<meta property="og:image" content="` + escape(image) + `">`
	}
	document = strings.Replace(document, "</head>", head+"</head>", 1)
	if indexable {
		document = strings.Replace(document, `<div id="root"></div>`, `<div id="root"></div><noscript><article><h1>`+escape(title)+`</h1><p>`+escape(description)+`</p><a href="/explore">Jelajahi Postter</a></article></noscript>`, 1)
	}
	return document
}

// Send indexable metadata with the SPA, without exposing followers-only content.
func PublicDocument(c http.Context) http.Response {
	source, err := os.ReadFile("./frontend/dist/index.html")
	if err != nil {
		return c.Response().String(503, "Frontend belum tersedia")
	}
	path := strings.Trim(c.Request().Origin().URL.Path, "/")
	title, description, image := "postter.us — Cerita, karya, dan koneksi baru", "Bagikan cerita, temukan inspirasi, dan terhubung dengan komunitas.", "https://postter.us/frontend/dist/images/postter-logo.png"
	canonical := "https://postter.us/" + path
	indexable := path == "" || path == "home" || path == "explore" || path == "shop" || path == "videos" || path == "about" || path == "terms" || path == "advertise" || path == "sitemaps" || path == "privacy" || path == "investor-relations"
	status := 200
	if publicUsername.MatchString(path) && !models.ReservedUsername(path) {
		var user models.User
		err := db.DB.Where("LOWER(username) = LOWER(?) AND account_status = 'active'", path).First(&user).Error
		if err != nil {
			status = 404
		}
		if err == nil && !user.IsPrivate {
			indexable = true
			title = user.Name + " (@" + *user.Username + ") · postter.us"
			canonical = "https://postter.us/" + url.PathEscape(*user.Username)
			if user.Bio != nil {
				description = *user.Bio
			}
			if user.AvatarURL != nil {
				image = *user.AvatarURL
			}
		}
	}
	parts := strings.Split(path, "/")
	if len(parts) == 2 && (parts[0] == "post" || parts[0] == "posts" || parts[0] == "videos") && publicHashPattern.MatchString(parts[1]) {
		var post models.Post
		status = 404
		if db.DB.Preload("Media").Preload("Link").Where("public_hash = ?", parts[1]).First(&post).Error == nil && canViewPost(0, &post) {
			status = 200
			indexable = true
			if post.Title != nil {
				title = *post.Title + " · postter.us"
			}
			if post.Content != nil {
				description = *post.Content
			}
			if len(post.Media) > 0 {
				image = post.Media[0].MediaURL
			} else if post.Link != nil && post.Link.ImageURL != nil {
				image = *post.Link.ImageURL
			}
		}
	}
	return c.Response().Header("Content-Type", "text/html; charset=utf-8").Header("Cache-Control", "no-store").Header("X-Frame-Options", "SAMEORIGIN").Header("Content-Security-Policy", "frame-ancestors 'self'").String(status, publicDocumentHTML(string(source), title, description, canonical, image, indexable))
}

func Robots(c http.Context) http.Response {
	return c.Response().Header("Content-Type", "text/plain; charset=utf-8").String(200, "User-agent: *\nAllow: /\nAllow: /api/v1/public/\nAllow: /api/v1/platform/settings\nDisallow: /admin\nDisallow: /messages\nDisallow: /settings\nDisallow: /api/\nSitemap: https://postter.us/sitemap.xml\n")
}

func Sitemap(c http.Context) http.Response {
	type entry struct {
		Loc        string `xml:"loc"`
		LastMod    string `xml:"lastmod,omitempty"`
		ChangeFreq string `xml:"changefreq,omitempty"`
		Priority   string `xml:"priority,omitempty"`
	}
	result := struct {
		XMLName xml.Name `xml:"urlset"`
		XMLNS   string   `xml:"xmlns,attr"`
		URLs    []entry  `xml:"url"`
	}{XMLNS: "http://www.sitemaps.org/schemas/sitemap/0.9"}
	today := time.Now().UTC().Format("2006-01-02")
	result.URLs = []entry{
		{Loc: "https://postter.us/", LastMod: today, ChangeFreq: "hourly", Priority: "1.0"},
		{Loc: "https://postter.us/home", LastMod: today, ChangeFreq: "hourly", Priority: "1.0"},
		{Loc: "https://postter.us/explore", LastMod: today, ChangeFreq: "hourly", Priority: "0.9"},
		{Loc: "https://postter.us/videos", LastMod: today, ChangeFreq: "hourly", Priority: "0.9"},
		{Loc: "https://postter.us/shop", LastMod: today, ChangeFreq: "daily", Priority: "0.9"},
		{Loc: "https://postter.us/about", LastMod: today, ChangeFreq: "monthly", Priority: "0.7"},
		{Loc: "https://postter.us/terms", LastMod: today, ChangeFreq: "monthly", Priority: "0.6"},
		{Loc: "https://postter.us/advertise", LastMod: today, ChangeFreq: "weekly", Priority: "0.8"},
		{Loc: "https://postter.us/privacy", LastMod: today, ChangeFreq: "monthly", Priority: "0.6"},
		{Loc: "https://postter.us/investor-relations", LastMod: today, ChangeFreq: "monthly", Priority: "0.7"},
		{Loc: "https://postter.us/sitemaps", LastMod: today, ChangeFreq: "daily", Priority: "0.7"},
	}
	var users []struct {
		Username  string
		UpdatedAt time.Time
	}
	if db.DB.Model(&models.User{}).Select("username, updated_at").Where("account_status = 'active' AND is_private = 0 AND username IS NOT NULL").Limit(20000).Find(&users).Error != nil {
		return c.Response().String(503, "Sitemap unavailable")
	}
	for _, u := range users {
		if !models.ReservedUsername(u.Username) {
			lastmod := today
			if !u.UpdatedAt.IsZero() {
				lastmod = u.UpdatedAt.UTC().Format("2006-01-02")
			}
			result.URLs = append(result.URLs, entry{
				Loc:        "https://postter.us/" + url.PathEscape(u.Username),
				LastMod:    lastmod,
				ChangeFreq: "weekly",
				Priority:   "0.7",
			})
		}
	}
	var posts []struct {
		PublicHash string
		PostType   string
		UpdatedAt  time.Time
	}
	err := db.DB.Table("posts").Select("posts.public_hash, posts.post_type, posts.updated_at").Joins("JOIN users ON users.id = posts.user_id").Where("posts.deleted_at IS NULL AND users.account_status = 'active' AND users.is_private = 0 AND posts.visibility = 'public' AND posts.repost_of_id IS NULL AND posts.public_hash IS NOT NULL").Order("posts.id desc").Limit(20000).Scan(&posts).Error
	if err != nil {
		return c.Response().String(503, "Sitemap unavailable")
	}
	for _, p := range posts {
		prefix := "/post/"
		if p.PostType == "video" {
			prefix = "/videos/"
		}
		lastmod := today
		if !p.UpdatedAt.IsZero() {
			lastmod = p.UpdatedAt.UTC().Format("2006-01-02")
		}
		result.URLs = append(result.URLs, entry{
			Loc:        "https://postter.us" + prefix + p.PublicHash,
			LastMod:    lastmod,
			ChangeFreq: "weekly",
			Priority:   "0.8",
		})
	}
	output, err := xml.MarshalIndent(result, "", "  ")
	if err != nil {
		return c.Response().String(503, "Sitemap unavailable")
	}
	return c.Response().Header("Content-Type", "application/xml; charset=utf-8").String(200, xml.Header+string(output))
}

func SitemapDirectory(c http.Context) http.Response {
	type dirUser struct {
		Name     string `json:"name"`
		Username string `json:"username"`
	}
	type dirPost struct {
		PublicHash string  `json:"public_hash"`
		Title      *string `json:"title"`
		PostType   string  `json:"post_type"`
	}
	users := make([]dirUser, 0)
	posts := make([]dirPost, 0)
	if db.DB != nil {
		var rawUsers []dirUser
		_ = db.DB.Model(&models.User{}).Select("name, username").Where("account_status = 'active' AND is_private = 0 AND username IS NOT NULL").Order("id desc").Limit(100).Find(&rawUsers).Error
		for _, u := range rawUsers {
			if !models.ReservedUsername(u.Username) {
				users = append(users, u)
			}
		}
		_ = db.DB.Table("posts").Select("posts.public_hash, posts.title, posts.post_type").Joins("JOIN users ON users.id = posts.user_id").Where("posts.deleted_at IS NULL AND users.account_status = 'active' AND users.is_private = 0 AND posts.visibility = 'public' AND posts.repost_of_id IS NULL AND posts.public_hash IS NOT NULL").Order("posts.id desc").Limit(100).Scan(&posts).Error
	}
	return c.Response().Json(200, http.Json{
		"users":       users,
		"posts":       posts,
		"sitemap_xml": "/sitemap.xml",
	})
}

func SubmitAdvertiseInquiry(c http.Context) http.Response {
	var input struct {
		BrandName  string `json:"brand_name"`
		Contact    string `json:"contact"`
		Email      string `json:"email"`
		Website    string `json:"website"`
		Placement  string `json:"placement"`
		Budget     string `json:"budget"`
		StartDate  string `json:"start_date"`
		EndDate    string `json:"end_date"`
		BannerURL  string `json:"banner_url"`
		TargetURL  string `json:"target_url"`
		Notes      string `json:"notes"`
	}
	if c.Request().Bind(&input) != nil {
		return c.Response().Json(400, http.Json{"error": "Data pengajuan iklan tidak valid."})
	}
	input.BrandName = strings.TrimSpace(input.BrandName)
	input.Email = strings.TrimSpace(input.Email)
	input.Placement = strings.TrimSpace(input.Placement)
	input.TargetURL = strings.TrimSpace(input.TargetURL)
	input.Notes = strings.TrimSpace(input.Notes)
	if utf8.RuneCountInString(input.BrandName) < 2 || utf8.RuneCountInString(input.BrandName) > 120 {
		return c.Response().Json(400, http.Json{"error": "Nama brand / perusahaan wajib diisi (2–120 karakter)."})
	}
	if _, err := mail.ParseAddress(input.Email); err != nil {
		return c.Response().Json(400, http.Json{"error": "Alamat email pengiklan tidak valid."})
	}
	placements := map[string]bool{"top_banner": true, "feed": true, "sidebar": true, "profile": true, "explore": true}
	if !placements[input.Placement] {
		input.Placement = "feed"
	}
	if input.TargetURL == "" || !safeConsoleURL(input.TargetURL, false) {
		input.TargetURL = "https://postter.us"
	}
	bannerURL := strings.TrimSpace(input.BannerURL)
	if bannerURL == "" || !safeConsoleURL(bannerURL, true) {
		bannerURL = "/frontend/dist/images/postter-logo.png"
	}
	now := time.Now().UTC()
	startsAt := now
	endsAt := now.Add(30 * 24 * time.Hour)
	if t, err := time.Parse("2006-01-02", input.StartDate); err == nil {
		startsAt = t
	}
	if t, err := time.Parse("2006-01-02", input.EndDate); err == nil && t.After(startsAt) {
		endsAt = t
	}
	desc := fmt.Sprintf("Pengajuan Iklan dari %s (%s | %s) · Budget: %s · %s", input.BrandName, input.Email, strings.TrimSpace(input.Contact), strings.TrimSpace(input.Budget), input.Notes)
	if utf8.RuneCountInString(desc) > 500 {
		desc = string([]rune(desc)[:500])
	}
	ad := models.AdCampaign{
		Title:       fmt.Sprintf("[Pengajuan] %s", input.BrandName),
		Description: desc,
		ImageURL:    bannerURL,
		TargetURL:   input.TargetURL,
		Placement:   input.Placement,
		Status:      "paused",
		StartsAt:    startsAt,
		EndsAt:      endsAt,
	}
	if db.DB != nil {
		if err := db.DB.Create(&ad).Error; err != nil {
			return c.Response().Json(503, http.Json{"error": "Gagal menyimpan pengajuan iklan."})
		}
		admins := []models.User{}
		if db.DB.Where("role = ? AND account_status = ?", models.RoleAdmin, "active").Find(&admins).Error == nil {
			for _, admin := range admins {
				entity := ad.ID
				_ = db.DB.Create(&models.Notification{
					UserID:     admin.ID,
					Type:       "system",
					EntityType: "ad_campaign",
					EntityID:   &entity,
					Message:    fmt.Sprintf("Pengajuan iklan baru dari %s (%s)", input.BrandName, input.Placement),
				}).Error
			}
		}
	}
	return c.Response().Json(201, http.Json{
		"ok":      true,
		"message": "Pengajuan pemasangan iklan berhasil dikirim dan masuk ke antrean peninjauan Admin.",
		"id":      ad.ID,
	})
}
