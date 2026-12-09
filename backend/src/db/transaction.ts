import type { PoolClient } from "pg";
import { pool } from "./database";

// Runs several queries as one unit: either all of them are saved or none are
export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN"); // to start and be able to return to it (the data)
    const result = await work(client);
    await client.query("COMMIT"); // to save the data to the database
    return result;
  } catch (error) {
    await client.query("ROLLBACK"); //to return the data to the initial phase of the data
    throw error;
  } finally {
    client.release();
  }
}
