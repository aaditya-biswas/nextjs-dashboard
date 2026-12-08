import bcrypt from 'bcrypt';
import { invoices, customers, revenue, users } from '../lib/placeholder-data';
import clientPromise from '@/app/lib/mongodb';

async function seedUsers() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const userCollection = db.collection('users');

  //
  await userCollection.createIndex({ email: 1 }, { unique: true }, {});

  // Equivalent ot SQL's "Insert ... ON CONFLICT DO NOTHING"
  const operations = await Promise.all(
    users.map(async (user) => {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      return {
        updateOne: {
          filter: { email: user.email },
          update: {
            $setOnInsert: {
              name: user.name,
              email: user.email,
              password: hashedPassword,
              createdAt: new Date(),
            },
          },
          upsert: true,
        },
      };
    }),
  );
  const result = await userCollection.bulkWrite(operations);
  return result;
}

async function seedInvoices() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const invoiceCollections = db.collection('invoices');

  const existing = await invoiceCollections.indexes();
  if (existing.some((i) => i.name === 'customer_id_1')) {
    await invoiceCollections.dropIndex('customer_id_1');
  }
  await invoiceCollections.createIndex({ customer_id: 1 });

  const invoiceOps = await Promise.all(
    invoices.map(async (invoice) => {
      return {
        updateOne: {
          filter: {
            customer_id: invoice.customer_id,
            amount: invoice.amount,
            date: invoice.date,
          },
          update: {
            $setOnInsert: {
              customer_id: invoice.customer_id,
              amount: invoice.amount,
              status: invoice.status,
              date: invoice.date,
            },
          },
          upsert: true,
        },
      };
    }),
  );

  const res = await invoiceCollections.bulkWrite(invoiceOps);
  return res;
}

async function seedCustomers() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const customersCollections = db.collection('customers');

  await customersCollections.createIndex({ id: 1 }, { unique: true }, {});

  const operations = await Promise.all(
    customers.map(async (customer) => {
      return {
        updateOne: {
          filter: { id: customer.id },
          update: {
            $setOnInsert: {
              id: customer.id,
              email: customer.email,
              name: customer.name,
              image_url: customer.image_url,
            },
          },
          upsert: true,
        },
      };
    }),
  );

  const res = await customersCollections.bulkWrite(operations);
  return res;
}

async function seedRevenue() {
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB);
  const revenueCollections = db.collection('revenue');

  await revenueCollections.createIndex({ month: 1 }, { unique: true }, {});

  const operations = await Promise.all(
    revenue.map(async (elem) => {
      return {
        updateOne: {
          filter: { month: elem.month },
          update: {
            $setOnInsert: {
              month: elem.month,
              revenue: elem.revenue,
            },
          },
          upsert: true,
        },
      };
    }),
  );

  const res = await revenueCollections.bulkWrite(operations);
  return res;
}

export async function GET() {
  try {
    const result = await Promise.all([
      seedUsers(),
      seedCustomers(),
      seedInvoices(),
      seedRevenue(),
    ]);

    return Response.json({ message: 'Database seeded successfully' });
  } catch (error) {
    return Response.json({ error }, { status: 500 });
  }
}
