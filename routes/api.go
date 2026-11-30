package routes

import (
	goravelhttp "github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/contracts/route"
	"github.com/goravel/framework/facades"
	"time"

	"goravel/app/helpers"
	"goravel/app/http/controllers"
	"goravel/app/http/middleware"
	"goravel/app/repositories"
	"goravel/app/services"
)

func Api() {
	// 1. Initialize Repositories
	userRepo := repositories.NewUserRepository()
	postRepo := repositories.NewPostRepository()
	portfolioRepo := repositories.NewPortfolioRepository()
	networkRepo := repositories.NewNetworkRepository()
	msgRepo := repositories.NewMessageRepository()

	// 2. Initialize Services
	authService := services.NewAuthService(userRepo)
	userService := services.NewUserService(userRepo)
	postService := services.NewPostService(postRepo, userRepo)
	portfolioService := services.NewPortfolioService(portfolioRepo)

	// 3. Initialize Controllers
	localStorage := helpers.GetLocalStorageService()
	authController := controllers.NewAuthController(authService)
	userController := controllers.NewUserController(userService, authService, postService)
	postController := controllers.NewPostController(postService, userController, localStorage)
	portfolioController := controllers.NewPortfolioController(portfolioService)
	networkController := controllers.NewNetworkController(networkRepo)
	msgController := controllers.NewMessageController(msgRepo)
	accountController := controllers.NewAccountController()
	socialController := controllers.NewSocialController()
	oauthController := controllers.NewOAuthController()

	// ==========================================
	// REST API Routes (JSON)
	// ==========================================
	api := facades.Route().Prefix("api/v1").Middleware(middleware.ConcurrentLimit(500))
	api.Get("health/live", controllers.HealthLive)
	api.Get("health/ready", controllers.HealthReady)

	// Public Auth Endpoints
	api.Middleware(middleware.RateLimit("register", 5, time.Minute)).Post("auth/register", authController.RegisterAPI)
	api.Middleware(middleware.RateLimit("login", 10, time.Minute)).Post("auth/login", authController.LoginAPI)
	api.Middleware(middleware.RateLimit("refresh", 30, time.Minute)).Post("auth/refresh", authController.RefreshAPI)
	api.Middleware(middleware.RateLimit("forgot-password", 5, time.Minute)).Post("auth/password/forgot", accountController.ForgotPassword)
	api.Middleware(middleware.RateLimit("reset-password", 10, time.Minute)).Post("auth/password/reset", accountController.ResetPassword)
	api.Middleware(middleware.RateLimit("reactivate", 5, time.Minute)).Post("auth/account/reactivate", accountController.ReactivateAccount)
	api.Middleware(middleware.RateLimit("oauth-start", 30, time.Minute)).Get("auth/oauth/{provider}/start", oauthController.Start)
	api.Middleware(middleware.RateLimit("oauth-callback", 30, time.Minute)).Get("auth/oauth/{provider}/callback", oauthController.Callback)
	api.Middleware(middleware.RateLimit("oauth-callback", 30, time.Minute)).Post("auth/oauth/{provider}/callback", oauthController.Callback)
	api.Get("embed/posts/{id}", socialController.EmbedPost)
	api.Middleware(middleware.PublicMaintenance(), middleware.RateLimit("public", 300, time.Minute)).Group(func(public route.Router) {
		public.Get("platform/settings", controllers.PlatformSettings)
		public.Get("public/posts", postController.PublicFeed)
		public.Get("public/explore", controllers.Explore)
		public.Get("public/trending-topics", controllers.TrendingTopics)
		public.Get("public/posts/{id}", postController.PublicPost)
		public.Get("public/posts/{id}/comments", socialController.PublicComments)
		public.Get("public/users/{id}", controllers.PublicProfile)
		public.Get("public/suggestions", networkController.PublicSuggestions)
		public.Get("public/sitemap-directory", controllers.SitemapDirectory)
		public.Post("public/advertise-inquiry", controllers.SubmitAdvertiseInquiry)
	})

	api.Middleware(middleware.RateLimit("traffic", 90, time.Minute)).Post("traffic", controllers.RecordTraffic)
	api.Get("ads", controllers.PublicAds)
	api.Middleware(middleware.RateLimit("ad-click", 60, time.Minute)).Get("ads/{id}/click", controllers.PublicAdClick)

	api.Middleware(middleware.RateLimit("guest-post", 5, time.Hour)).Post("guest/posts", controllers.GuestPost)
	// Authenticated Endpoints
	api.Middleware(middleware.AuthMiddleware(), middleware.PlatformPolicy(), middleware.RateLimit("api", 300, time.Minute), middleware.ActivityLog()).Group(func(router route.Router) {
		// Auth
		router.Post("auth/logout", authController.LogoutAPI)
		router.Get("auth/session", controllers.SessionInfo)
		router.Post("auth/activity", controllers.SessionActivity)
		router.Put("auth/password", accountController.ChangePassword)
		router.Post("auth/verification/request", accountController.RequestVerification)
		router.Post("auth/verification/confirm", accountController.ConfirmVerification)

		// Users
		router.Get("users/{id}", userController.GetProfileAPI)
		router.Put("users/profile", userController.UpdateProfileAPI)
		router.Put("users/settings", accountController.UpdateSettings)
		router.Post("users/account/delete", accountController.DeleteAccount)
		router.Post("users/{id}/block", accountController.BlockUser)
		router.Delete("users/{id}/block", accountController.UnblockUser)
		router.Get("users/blocked", accountController.BlockedUsers)
		router.Post("users/{id}/follow", socialController.Follow)
		router.Delete("users/{id}/follow", socialController.Unfollow)
		router.Get("users/{id}/followers", socialController.Followers)
		router.Get("users/{id}/following", socialController.Following)
		router.Get("users/saved-posts", socialController.SavedPosts)

		// Posts
		router.Get("explore", controllers.Explore)
		router.Post("posts", postController.CreatePostAPI)
		router.Get("posts", postController.GetFeedAPI)
		router.Get("posts/{id}", postController.GetPostAPI)
		router.Delete("posts/{id}", postController.DeletePostAPI)
		router.Put("posts/{id}", postController.UpdatePostAPI)
		router.Middleware(middleware.ConcurrentLimit(20), middleware.RateLimit("link-preview", 30, time.Minute)).Get("posts/link-preview", postController.GetLinkPreviewAPI)
		router.Post("posts/{id}/like", postController.LikePostAPI)
		router.Post("posts/{id}/comment", postController.CommentPostAPI)
		router.Get("posts/{id}/comments", socialController.Comments)
		router.Post("posts/{id}/comments/reply", socialController.ReplyComment)
		router.Put("comments/{id}", socialController.EditComment)
		router.Delete("comments/{id}", socialController.DeleteComment)
		router.Post("posts/{id}/save", socialController.ToggleSave)
		router.Post("posts/{id}/repost", socialController.Repost)
		router.Post("posts/{id}/share", socialController.Share)
		router.Post("posts/{id}/report", socialController.Report)
		router.Post("posts/{id}/view", socialController.RecordView)
		router.Get("posts/{id}/embed-code", socialController.EmbedCode)
		router.Get("search", socialController.Search)
		router.Get("notifications", socialController.Notifications)
		router.Put("notifications/{id}/read", socialController.ReadNotification)

		// Uploads
		router.Post("media/upload", postController.UploadMediaAPI)

		// Portfolios
		router.Get("users/{id}/portfolios", portfolioController.GetPortfolios)
		router.Post("users/profile/portfolios", portfolioController.CreatePortfolio)
		router.Delete("users/profile/portfolios/{id}", portfolioController.DeletePortfolio)

		// Network
		router.Get("network/connections", networkController.GetConnections)
		router.Get("network/requests", networkController.GetPendingRequests)
		router.Get("network/suggestions", networkController.GetSuggestions)
		router.Post("network/request", networkController.SendRequest)
		router.Post("network/accept", networkController.AcceptRequest)
		router.Post("network/decline", networkController.DeclineRequest)

		// Jobs is disabled; retain explicit responses for old clients.
		jobsDisabled := func(c goravelhttp.Context) goravelhttp.Response {
			return c.Response().Json(410, goravelhttp.Json{"error": "Fitur Jobs dinonaktifkan."})
		}
		router.Get("jobs", jobsDisabled)
		router.Post("jobs/apply", jobsDisabled)

		// Messages
		router.Get("messages/conversations", msgController.GetConversations)
		router.Get("messages/users/{id}/settings", msgController.ConversationSettings)
		router.Get("messages/users/{id}/presence", msgController.GetPresence)
		router.Put("messages/users/{id}/settings", msgController.UpdateConversationSettings)
		router.Delete("messages/users/{id}/history", msgController.DeleteConversationHistory)
		router.Post("messages/users/{id}/report", msgController.ReportConversation)
		router.Get("messages", msgController.GetMessages)
		router.Post("messages", msgController.SendMessage)
		router.Post("messages/upload", msgController.UploadAttachment)
		router.Get("messages/attachments/{file}", msgController.DownloadAttachment)
		router.Post("messages/intent", msgController.CreateIntent)
		router.Post("messages/intent/resolve", msgController.ResolveIntent)
		router.Post("messages/call/signal", msgController.SendCallSignal)
		router.Get("messages/call/poll", msgController.PollCallSignals)
		router.Get("messages/call/config", msgController.GetCallConfig)

		router.Middleware(middleware.RateLimit("two-factor", 8, time.Minute)).Post("auth/2fa/setup", controllers.TwoFactorSetup)
		router.Middleware(middleware.RateLimit("two-factor", 8, time.Minute)).Post("auth/2fa/confirm", controllers.TwoFactorConfirm)
		router.Get("push/config", controllers.PushConfig)
		router.Post("push/subscription", controllers.PushSubscribe)
		router.Delete("push/subscription", controllers.PushSubscribe)
		// Admin Operations
		router.Middleware(middleware.StaffMiddleware()).Group(func(admin route.Router) {
			admin.Get("admin/console/users", controllers.AdminConsoleUsers)
			admin.Get("admin/console/users/{id}", controllers.AdminConsoleUser)
			admin.Post("admin/console/users", controllers.AdminCreateUser)
			admin.Put("admin/console/users/{id}", controllers.AdminSaveUser)
			admin.Get("admin/console/settings", controllers.AdminConsoleSettings)
			admin.Put("admin/console/settings", controllers.AdminConsoleSettings)
			admin.Get("admin/analytics", controllers.AdminAnalytics)
			admin.Get("admin/ads", controllers.AdminAds)
			admin.Post("admin/ads", controllers.AdminAds)
			admin.Put("admin/ads/{id}", controllers.AdminAds)
			admin.Delete("admin/ads/{id}", controllers.AdminAds)
			admin.Delete("admin/sessions/{id}", controllers.AdminRevokeSession)
			admin.Delete("admin/posts/{id}/purge", controllers.AdminPurgePost)
			admin.Put("admin/posts/{id}", controllers.AdminEditPost)
			admin.Get("admin/stats", userController.AdminGetStatsAPI)
			admin.Put("admin/settings", controllers.UpdatePlatformSettings)
			admin.Get("admin/activity", controllers.AdminActivity)
			admin.Get("admin/sessions", controllers.AdminSessions)
			admin.Get("admin/posts", controllers.AdminPosts)
			admin.Delete("admin/posts/{id}", postController.AdminDeletePost)
			admin.Post("admin/posts/{id}/restore", controllers.AdminRestorePost)
			admin.Put("admin/posts/{id}/sponsor", controllers.AdminSponsorPost)
			admin.Put("admin/users/{id}/verification", controllers.AdminVerifyUser)
			admin.Delete("admin/users/{id}", postController.AdminDeleteUser)
			admin.Get("admin/users", userController.AdminGetUsersAPI)
			admin.Get("admin/reports", socialController.AdminReports)
			admin.Get("admin/conversation-reports", msgController.AdminConversationReports)
			admin.Put("admin/conversation-reports/{id}", msgController.ReviewConversationReport)
			admin.Put("admin/reports/{id}", socialController.ReviewReport)
			admin.Post("admin/users/{id}/block", socialController.AdminBlockUser)
			admin.Delete("admin/users/{id}/block", socialController.AdminUnblockUser)
		})
	})
}
