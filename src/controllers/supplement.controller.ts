/** Translates supplement HTTP requests, query strings, and uploaded files into service calls. */
import { NextFunction, Request, Response } from "express";
import SupplementService from "../models/Supplement.service";
import { ExtendedRequest } from "../libs/types/common";
const service = new SupplementService();

export const list = async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.getSupplements(req.query)); } catch (e) { next(e); } };
export const detail = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.getSupplement(req.params.id, req.member?._id)); } catch (e) { next(e); } };
export const setLike = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.setLike(req.params.id, req.member!._id, req.body.liked === true)); } catch (e) { next(e); } };
export const create = async (req: Request, res: Response, next: NextFunction) => { try { if (req.files) req.body.images = (req.files as Express.Multer.File[]).map((f) => `/uploads/supplements/${f.filename}`); res.status(201).json(await service.create(req.body)); } catch (e) { next(e); } };
export const update = async (req: Request, res: Response, next: NextFunction) => { try { if (req.files) req.body.images = (req.files as Express.Multer.File[]).map((f) => `/uploads/supplements/${f.filename}`); res.json(await service.update(req.params.id, req.body)); } catch (e) { next(e); } };
export const deactivate = async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.deactivate(req.params.id)); } catch (e) { next(e); } };
