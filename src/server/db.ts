import mongoose from "mongoose";

// The Sinop app uses its OWN database (default "sinop") on the same cluster,
// so it can never touch the live 3rd Space data in the legacy database.
const g = globalThis as unknown as { __sinopConn?: Promise<mongoose.Connection> };

export function sinopConnection(): Promise<mongoose.Connection> {
  if (!g.__sinopConn) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");
    const dbName = process.env.SINOP_DB_NAME || "sinop";
    g.__sinopConn = mongoose
      .createConnection(uri, { dbName, bufferCommands: false, maxPoolSize: 10 })
      .asPromise()
      .catch((err) => {
        g.__sinopConn = undefined;
        throw err;
      });
  }
  return g.__sinopConn;
}
