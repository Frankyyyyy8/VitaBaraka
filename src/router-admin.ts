/** Separate SSR administration router; public API routes never render admin pages. */
import { Router } from "express";
import adminController from "./controllers/admin.controller";
import uploader from "./libs/utils/uploader";
import multer from "multer";
import { Message } from "./libs/Errors";

const routerAdmin = Router();
routerAdmin.get("/login", adminController.loginPage);
routerAdmin.post("/login", adminController.processLogin);
routerAdmin.post("/logout", adminController.logout);
routerAdmin.use(adminController.verifyAdmin);
routerAdmin.get("/", (_req, res) => res.redirect("/admin/dashboard"));
routerAdmin.get("/dashboard", adminController.dashboard);
routerAdmin.get("/profile", adminController.profile);
const profileImageUpload = uploader("members", {
  maxFileSize: 2 * 1024 * 1024,
  maxFiles: 1,
}).single("memberImage");
routerAdmin.post(
  "/profile",
  (req, res, next) =>
    profileImageUpload(req, res, (error) => {
      if (!error) return next();
      const message =
        error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
          ? Message.IMAGE_TOO_LARGE
          : error.message;
      return res.status(400).render("admin/profile", {
        page: "profile",
        error: message,
        notice: "",
        form: res.locals.admin,
      });
    }),
  adminController.updateProfile,
);
routerAdmin.post("/profile/image/remove", adminController.removeProfileImage);
routerAdmin.post("/profile/password", adminController.changeProfilePassword);
routerAdmin.get("/supplements", adminController.supplements);
routerAdmin.get("/supplements/new", adminController.supplementForm);
routerAdmin.get("/supplements/:id/edit", adminController.supplementForm);
routerAdmin.post("/supplements", uploader("supplements").array("images", 5), adminController.createSupplement);
routerAdmin.post("/supplements/:id", uploader("supplements").array("images", 5), adminController.updateSupplement);
routerAdmin.post("/supplements/:id/deactivate", adminController.deactivateSupplement);
routerAdmin.get("/orders", adminController.orders);
routerAdmin.post("/orders/:id/status", adminController.updateOrderStatus);
routerAdmin.get("/members", adminController.members);
routerAdmin.post("/members/:id/status", adminController.updateMemberStatus);
routerAdmin.get("/reviews", adminController.reviews);
routerAdmin.post("/reviews/:id/delete", adminController.deleteReview);
routerAdmin.get("/categories", adminController.categories);
routerAdmin.post("/categories", adminController.createCategory);
routerAdmin.post("/categories/:id/toggle", adminController.toggleCategory);
routerAdmin.get("/articles", adminController.articles);
routerAdmin.get("/articles/new", adminController.articleForm);
routerAdmin.get("/articles/:id/edit", adminController.articleForm);
routerAdmin.post("/articles", uploader("articles", { maxFiles: 1 }).single("coverImage"), adminController.createArticle);
routerAdmin.post("/articles/:id", uploader("articles", { maxFiles: 1 }).single("coverImage"), adminController.updateArticle);
routerAdmin.post("/articles/:id/archive", adminController.archiveArticle);

export default routerAdmin;
