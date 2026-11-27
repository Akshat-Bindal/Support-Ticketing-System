import { Ticket } from '../models/Ticket';

const toMap = (rows: { _id: string; count: number }[]) =>
  Object.fromEntries(rows.map((r) => [r._id, r.count]));

export const getStats = async () => {
  const group = (field: string) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];
  const [result] = await Ticket.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: group('status'),
        byPriority: group('priority'),
        byCategory: group('category'),
      },
    },
  ]);

  return {
    total: result.total[0]?.count ?? 0,
    byStatus: toMap(result.byStatus),
    byPriority: toMap(result.byPriority),
    byCategory: toMap(result.byCategory),
  };
};
