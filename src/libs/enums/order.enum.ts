/**
 * Fulfilment states shared by customer and administrator flows.
 * Keeping these values in one enum prevents invalid free-form statuses from
 * entering MongoDB and makes allowed transitions explicit in OrderService.
 */
export enum OrderStatus { PENDING = "PENDING", CONFIRMED = "CONFIRMED", SHIPPED = "SHIPPED", DELIVERED = "DELIVERED", CANCELLED = "CANCELLED" }
