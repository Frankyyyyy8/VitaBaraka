/** SSR HTTP layer: validates request data, calls AdminService, and renders or redirects. */
import { NextFunction, Request, Response } from "express";
import { config } from "../libs/config";
import { MemberType } from "../libs/enums/member.enum";
import { OrderStatus } from "../libs/enums/order.enum";
import { SupplementStatus } from "../libs/enums/supplement.enum";
import AdminService from "../models/Admin.service";
import AuthService from "../models/Auth.service";
import MemberService, { ProfileInput } from "../models/Member.service";
import { Message } from "../libs/Errors";
import { removeUploadedMemberImage } from "../libs/utils/uploader";
import ArticleService from "../models/Article.service";
import { ContentStatus } from "../libs/enums/content.enum";

class AdminController {
  private readonly adminCookieName = "adminAccessToken";
  private readonly adminService = new AdminService();
  private readonly memberService = new MemberService();
  private readonly authService = new AuthService();
  private readonly articleService = new ArticleService();
  private readonly cookieOptions = {
    httpOnly: true,
    secure: config.nodeEnv === "production",
    sameSite: "lax" as const,
    path: "/admin",
    maxAge: 7 * 24 * 3600 * 1000,
  };
  private readonly profileNotices: Record<string, string> = {
    "profile-updated": "Your profile details have been updated.",
    "image-removed": "Your profile picture has been removed.",
    "password-updated": "Your password has been updated securely.",
  };

  public loginPage = (_req: Request, res: Response) => res.render("admin/login", { error: "" });

  public processLogin = async (req: Request, res: Response) => {
    try {
      const member = await this.memberService.login(req.body.memberNick, req.body.memberPassword);
      if (member.memberType !== MemberType.ADMIN) return res.status(403).render("admin/login", { error: Message.ADMIN_ACCOUNT_REQUIRED });
      return res.cookie(this.adminCookieName, this.authService.createToken(member as never), this.cookieOptions).redirect("/admin/dashboard");
    } catch (error) {
      return res.status(401).render("admin/login", { error: error instanceof Error ? error.message : Message.LOGIN_FAILED });
    }
  };

  public logout = (_req: Request, res: Response) => res.clearCookie(this.adminCookieName, this.cookieOptions).redirect("/admin/login");

  public verifyAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokenMember = this.authService.checkAuth(req.cookies?.[this.adminCookieName] || "");
      const member = await this.memberService.getMemberDetail(tokenMember._id);
      if (member.memberType !== MemberType.ADMIN) throw new Error(Message.FORBIDDEN);
      // Use the current database record so profile changes appear without a new JWT.
      res.locals.admin = member;
      next();
    } catch {
      res.redirect("/admin/login");
    }
  };

  public dashboard = async (_req: Request, res: Response, next: NextFunction) => {
    try { res.render("admin/dashboard", { page: "dashboard", ...(await this.adminService.getDashboard()) }); } catch (error) { next(error); }
  };

  public profile = (req: Request, res: Response) =>
    res.render("admin/profile", {
      page: "profile",
      error: "",
      notice: this.profileNotices[String(req.query.notice)] || "",
      form: res.locals.admin,
    });

  public updateProfile = async (req: Request, res: Response) => {
    const uploadedImage = req.file
      ? `/uploads/members/${req.file.filename}`
      : undefined;
    try {
      const current = res.locals.admin;
      const updated = await this.memberService.updateProfile(
        current._id,
        req.body as ProfileInput,
        uploadedImage,
      );
      if (uploadedImage && current.memberImage)
        await removeUploadedMemberImage(current.memberImage);
      // Refresh the JWT because nickname is included in its minimal identity payload.
      res.cookie(
        this.adminCookieName,
        this.authService.createToken(updated as never),
        this.cookieOptions,
      );
      res.redirect("/admin/profile?notice=profile-updated");
    } catch (error) {
      if (uploadedImage) await removeUploadedMemberImage(uploadedImage);
      res.status(400).render("admin/profile", {
        page: "profile",
        error: error instanceof Error ? error.message : Message.SOMETHING_WENT_WRONG,
        notice: "",
        form: { ...res.locals.admin.toObject(), ...req.body },
      });
    }
  };

  public removeProfileImage = async (_req: Request, res: Response) => {
    try {
      const current = res.locals.admin;
      await this.memberService.removeProfileImage(current._id);
      await removeUploadedMemberImage(current.memberImage);
      res.redirect("/admin/profile?notice=image-removed");
    } catch (error) {
      res.status(400).render("admin/profile", {
        page: "profile",
        error: error instanceof Error ? error.message : Message.SOMETHING_WENT_WRONG,
        notice: "",
        form: res.locals.admin,
      });
    }
  };

  public changeProfilePassword = async (req: Request, res: Response) => {
    try {
      if (req.body.newPassword !== req.body.confirmPassword)
        throw new Error(Message.PASSWORD_CONFIRMATION_MISMATCH);
      await this.memberService.changePassword(
        res.locals.admin._id,
        req.body.currentPassword,
        req.body.newPassword,
      );
      res.redirect("/admin/profile?notice=password-updated");
    } catch (error) {
      res.status(400).render("admin/profile", {
        page: "profile",
        error: error instanceof Error ? error.message : Message.SOMETHING_WENT_WRONG,
        notice: "",
        form: res.locals.admin,
      });
    }
  };

  public supplements = async (req: Request, res: Response, next: NextFunction) => {
    try { res.render("admin/supplements", { page: "supplements", supplements: await this.adminService.getSupplements(req.query), query: req.query }); } catch (error) { next(error); }
  };

  public supplementForm = async (req: Request, res: Response, next: NextFunction) => {
    try { res.render("admin/supplement-form", { page: "supplements", ...(await this.adminService.getSupplementForm(req.params.id)) }); } catch (error) { next(error); }
  };

  private supplementInput(req: Request) {
    const files = req.files as Express.Multer.File[] | undefined;
    return {
      name: req.body.name,
      brand: req.body.brand,
      category: req.body.category,
      description: req.body.description,
      price: Number(req.body.price),
      discountPrice: req.body.discountPrice ? Number(req.body.discountPrice) : undefined,
      stock: Number(req.body.stock),
      status: req.body.status || SupplementStatus.ACTIVE,
      halalCertified: req.body.halalCertified === "on",
      servingSize: req.body.servingSize,
      servingsPerContainer: Number(req.body.servingsPerContainer) || undefined,
      ingredients: String(req.body.ingredients || "").split(",").map((item) => item.trim()).filter(Boolean),
      benefits: String(req.body.benefits || "").split("\n").map((item) => item.trim()).filter(Boolean),
      warnings: String(req.body.warnings || "").split("\n").map((item) => item.trim()).filter(Boolean),
      ...(files?.length ? { images: files.map((file) => `/uploads/supplements/${file.filename}`) } : {}),
    };
  }

  public createSupplement = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.createSupplement(this.supplementInput(req)); res.redirect("/admin/supplements"); } catch (error) { next(error); } };
  public updateSupplement = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.updateSupplement(req.params.id, this.supplementInput(req)); res.redirect("/admin/supplements"); } catch (error) { next(error); } };
  public deactivateSupplement = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.deactivateSupplement(req.params.id); res.redirect("/admin/supplements"); } catch (error) { next(error); } };
  public orders = async (req: Request, res: Response, next: NextFunction) => { try { res.render("admin/orders", { page: "orders", orders: await this.adminService.getOrders(req.query), statuses: Object.values(OrderStatus), query: req.query }); } catch (error) { next(error); } };
  public updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.updateOrderStatus(req.params.id, req.body.status); res.redirect("/admin/orders"); } catch (error) { next(error); } };
  public members = async (req: Request, res: Response, next: NextFunction) => { try { res.render("admin/members", { page: "members", members: await this.adminService.getMembers(req.query), query: req.query }); } catch (error) { next(error); } };
  public updateMemberStatus = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.updateMemberStatus(req.params.id, req.body.memberStatus); res.redirect("/admin/members"); } catch (error) { next(error); } };
  public reviews = async (_req: Request, res: Response, next: NextFunction) => { try { res.render("admin/reviews", { page: "reviews", reviews: await this.adminService.getReviews() }); } catch (error) { next(error); } };
  public deleteReview = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.deleteReview(req.params.id); res.redirect("/admin/reviews"); } catch (error) { next(error); } };
  public categories = async (_req: Request, res: Response, next: NextFunction) => { try { res.render("admin/categories", { page: "categories", categories: await this.adminService.getCategories() }); } catch (error) { next(error); } };
  public createCategory = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.createCategory(req.body); res.redirect("/admin/categories"); } catch (error) { next(error); } };
  public toggleCategory = async (req: Request, res: Response, next: NextFunction) => { try { await this.adminService.toggleCategory(req.params.id, req.body.active === "true"); res.redirect("/admin/categories"); } catch (error) { next(error); } };

  public articles = async (req: Request, res: Response, next: NextFunction) => {
    try { res.render("admin/articles", { page: "articles", articles: await this.articleService.listAdmin(req.query), query: req.query }); } catch (error) { next(error); }
  };
  public articleForm = async (req: Request, res: Response, next: NextFunction) => {
    try { res.render("admin/article-form", { page: "articles", article: await this.articleService.getAdmin(req.params.id), statuses: Object.values(ContentStatus) }); } catch (error) { next(error); }
  };
  private articleInput(req: Request) {
    return {
      title: req.body.title, slug: req.body.slug, excerpt: req.body.excerpt,
      content: req.body.content, category: req.body.category,
      tags: String(req.body.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean),
      featured: req.body.featured === "on",
      status: req.body.status || ContentStatus.DRAFT,
      publishedAt: req.body.publishedAt || undefined,
      ...(req.file ? { coverImage: `/uploads/articles/${req.file.filename}` } : {}),
    };
  }
  public createArticle = async (req: Request, res: Response, next: NextFunction) => { try { await this.articleService.create(this.articleInput(req)); res.redirect("/admin/articles"); } catch (error) { next(error); } };
  public updateArticle = async (req: Request, res: Response, next: NextFunction) => { try { await this.articleService.update(req.params.id, this.articleInput(req)); res.redirect("/admin/articles"); } catch (error) { next(error); } };
  public archiveArticle = async (req: Request, res: Response, next: NextFunction) => { try { await this.articleService.archive(req.params.id); res.redirect("/admin/articles"); } catch (error) { next(error); } };
}

export default new AdminController();
