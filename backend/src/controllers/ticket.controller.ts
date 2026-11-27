import { Request, Response } from 'express';
import * as tickets from '../services/ticket.service';
import * as comments from '../services/comment.service';
import { ListTicketsQuery } from '../validators/schemas';

export const create = async (req: Request, res: Response) => {
  const data = await tickets.createTicket(req.user!, req.body);
  res.status(201).json({ success: true, data });
};

export const list = async (req: Request, res: Response) => {
  const result = await tickets.listTickets(req.user!, req.query as unknown as ListTicketsQuery);
  res.json({ success: true, ...result });
};

export const get = async (req: Request, res: Response) => {
  res.json({ success: true, data: await tickets.getTicket(req.user!, req.params.id) });
};

export const update = async (req: Request, res: Response) => {
  res.json({ success: true, data: await tickets.updateTicket(req.user!, req.params.id, req.body) });
};

export const remove = async (req: Request, res: Response) => {
  await tickets.deleteTicket(req.user!, req.params.id);
  res.json({ success: true, message: 'Ticket deleted' });
};

export const updateStatus = async (req: Request, res: Response) => {
  res.json({ success: true, data: await tickets.changeStatus(req.user!, req.params.id, req.body.status) });
};

export const updatePriority = async (req: Request, res: Response) => {
  res.json({ success: true, data: await tickets.changePriority(req.user!, req.params.id, req.body.priority) });
};

export const activity = async (req: Request, res: Response) => {
  res.json({ success: true, data: await tickets.getActivity(req.user!, req.params.id) });
};

export const addComment = async (req: Request, res: Response) => {
  const data = await comments.addComment(req.user!, req.params.id, req.body.message);
  res.status(201).json({ success: true, data });
};

export const listComments = async (req: Request, res: Response) => {
  res.json({ success: true, data: await comments.listComments(req.user!, req.params.id) });
};
