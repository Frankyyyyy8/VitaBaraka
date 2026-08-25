import { NextFunction, Request, Response } from "express";
import ArticleService from "../models/Article.service";
const service = new ArticleService();

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try { res.json(await service.listPublic(req.query)); } catch (error) { next(error); }
};
export const detail = async (req: Request, res: Response, next: NextFunction) => {
  try { res.json(await service.getPublic(req.params.slug)); } catch (error) { next(error); }
};
