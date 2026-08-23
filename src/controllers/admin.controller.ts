/** SSR HTTP layer: validates request data, calls AdminService, and renders or redirects. */
import { NextFunction, Request, Response } from "express";
import { config } from "../libs/config";
import { MemberType } from "../libs/enums/member.enum";
import { OrderStatus } from "../libs/enums/order.enum";
import { SupplementStatus } from "../libs/enums/supplement.enum";
import AdminService from "../models/Admin.service";
import AuthService from "../models/Auth.service";
import MemberService from "../models/Member.service";
import { Message } from "../libs/Errors";

class AdminController {
  private readonly adminService = new AdminService();
  private readonly memberService = new MemberService();
  private readonly authService = new AuthService();
  private readonly cookieOptions = {
    httpOnly: true,
    secure: config.nodeEnv === "production",
    sameSite: "lax" as const,
    maxAge: 7 * 24 * 3600 * 1000,
  };

  public loginPage = (_req: Request, res: Response) => res.render("admin/login", { error: "" });

  public processLogin = async (req: Request, res: Response) => {
    try {
      const member = await this.memberService.login(req.body.memberNick, req.body.memberPassword);
      if (member.memberType !== MemberType.ADMIN) return res.status(403).render("admin/login", { error: Message.ADMIN_ACCOUNT_REQUIRED });
      return res.cookie("accessToken", this.authService.createToken(member as never), this.cookieOptions).redirect("/admin/dashboard");
    } catch (error) {
      return res.status(401).render("admin/login", { error: error instanceof Error ? error.message : Message.LOGIN_FAILED });
    }
  };

  public logout = (_req: Request, res: Response) => res.clearCookie("accessToken", this.cookieOptions).redirect("/admin/login");

  public verifyAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokenMember = this.authService.checkAuth(req.cookies?.accessToken || "");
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
}

export default new AdminController();
