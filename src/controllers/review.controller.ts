/** Review HTTP adapter takes product ID from the URL and member ID from authentication. */
import { NextFunction, Request, Response } from "express";
import { ExtendedRequest } from "../libs/types/common";
import ReviewService from "../models/Review.service";
const service = new ReviewService();

export const createReview = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.status(201).json(await service.create(req.member!._id, req.params.supplementId, Number(req.body.rating), req.body.comment)); } catch (e) { next(e); } };
export const listReviews = async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.getBySupplement(req.params.supplementId)); } catch (e) { next(e); } };
