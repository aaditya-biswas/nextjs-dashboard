// import postgres from 'postgres';
import clientPromise from '@/app/lib/mongodb';
// const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

// async function listInvoices() {
// 	const data = await sql`
//     SELECT invoices.amount, customers.name
//     FROM invoices
//     JOIN customers ON invoices.customer_id = customers.id
//     WHERE invoices.amount = 666;
//   `;

// 	return data;
// }

async function listInvoices() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const invoicesCollection = db.collection('invoices');

  const pipeline = [
    // 1. WHERE invoices.amount = 666
    {
      $match: {
        amount: 666, // Shorthand for { $eq: 666 }
      },
    },
    // 2. JOIN customers ON invoices.customer_id = customers.id
    {
      $lookup: {
        from: 'customers',
        localField: 'customer_id',
        foreignField: 'id',
        as: 'customer',
      },
    },
    // 3. Flatten array & act as an INNER JOIN (drops unmatched invoices)
    {
      $unwind: '$customer',
    },
    // 4. SELECT invoices.amount, customers.name
    {
      $project: {
        _id: 0, // Exclude MongoDB's default _id
        amount: 1,
        name: '$customer.name',
      },
    },
  ];

  return invoicesCollection.aggregate(pipeline).toArray();
}

export async function GET() {
  try {
    return Response.json(await listInvoices());
  } catch (error) {
    return Response.json({ error }, { status: 500 });
  }
}
