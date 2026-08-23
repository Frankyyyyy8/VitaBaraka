/** Order HTTP adapter passes authenticated identity into secure order business logic. */
import { NextFunction, Response } from "express";
import { ExtendedRequest } from "../libs/types/common";
import { MemberType } from "../libs/enums/member.enum";
import OrderService from "../models/Order.service";
const service = new OrderService();

export const createOrder = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.status(201).json(await service.create(req.member!._id, req.body)); } catch (e) { next(e); } };
export const myOrders = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.getMyOrders(req.member!._id)); } catch (e) { next(e); } };
export const orderDetail = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.getDetail(req.params.id, req.member!._id, req.member!.memberType === MemberType.ADMIN)); } catch (e) { next(e); } };
export const allOrders = async (_req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.getAll()); } catch (e) { next(e); } };
export const updateOrderStatus = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await service.updateStatus(req.params.id, req.body.status)); } catch (e) { next(e); } };
