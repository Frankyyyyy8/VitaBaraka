/** Separate SSR administration router; public API routes never render admin pages. */
import { Router } from "express";
import adminController from "./controllers/admin.controller";
import uploader from "./libs/utils/uploader";

const routerAdmin = Router();
routerAdmin.get("/login", adminController.loginPage);
routerAdmin.post("/login", adminController.processLogin);
routerAdmin.post("/logout", adminController.logout);
routerAdmin.use(adminController.verifyAdmin);
routerAdmin.get("/", (_req, res) => res.redirect("/admin/dashboard"));
routerAdmin.get("/dashboard", adminController.dashboard);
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

export default routerAdmin;
