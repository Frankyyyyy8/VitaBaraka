/** Small category HTTP controller; public reads and administrator-only creation. */
import { NextFunction, Request, Response } from "express";
import CategoryService from "../models/Category.service";

const categoryService = new CategoryService();

export const listCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(await categoryService.getActive());
  } catch (e) {
    next(e);
  }
};
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.status(201).json(await categoryService.create(req.body));
  } catch (e) {
    next(e);
  }
};
