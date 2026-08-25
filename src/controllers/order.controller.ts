/**
 * Order HTTP adapter.
 * Controllers know about Express, status codes, parameters, and authenticated
 * request identity. Pricing, inventory, ownership, and lifecycle rules stay in
 * OrderService so REST and future interfaces share the same business behavior.
 */
import { NextFunction, Response } from "express";
import { ExtendedRequest } from "../libs/types/common";
import { MemberType } from "../libs/enums/member.enum";
import OrderService from "../models/Order.service";
import AppError, { HttpCode, Message } from "../libs/Errors";

// A stateless service instance can be reused safely across incoming requests.
const service = new OrderService();

/** Creates a server-priced order for the authenticated member. */
export const createOrder = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.status(HttpCode.CREATED).json(
      await service.create(req.member!._id, req.body),
    );
  } catch (error) {
    next(error);
  }
};

/** Returns only orders that belong to the current member and remain in history. */
export const myOrders = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(await service.getMyOrders(req.member!._id));
  } catch (error) {
    next(error);
  }
};

/** Reads one order with owner checks; admins may inspect any operational record. */
export const orderDetail = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(
      await service.getDetail(
        req.params.id,
        req.member!._id,
        req.member!.memberType === MemberType.ADMIN,
      ),
    );
  } catch (error) {
    next(error);
  }
};

/** Supplies the protected administration interface with complete order data. */
export const allOrders = async (
  _req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(await service.getAll());
  } catch (error) {
    next(error);
  }
};

/** Advances fulfilment; middleware and service rules both protect this operation. */
export const updateOrderStatus = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(await service.updateStatus(req.params.id, req.body.status));
  } catch (error) {
    next(error);
  }
};

/** Cancels a pending member-owned order and returns its reserved stock. */
export const cancelOrder = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const order = await service.cancelPending(req.params.id, req.member!._id);
    if (!order)
      throw new AppError(HttpCode.CONFLICT, Message.ORDER_CANNOT_BE_CANCELLED);
    res.json({ id: req.params.id, status: "CANCELLED" });
  } catch (error) {
    next(error);
  }
};

/** Hides a terminal order from member history without destroying audit data. */
export const removeOrder = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(
      await service.removeFromMemberHistory(req.params.id, req.member!._id),
    );
  } catch (error) {
    next(error);
  }
};
