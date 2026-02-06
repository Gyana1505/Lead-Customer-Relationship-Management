import { db } from "../db.js";

const TryCatchTransaction = (handler) => {
  return async (req, res, next) => {
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // ✅ pass conn as 3rd argument
      await handler(req, res, conn);

      await conn.commit();
    } catch (error) {
      await conn.rollback();
      res.status(500).json({
        message: error.message,
      });
    } finally {
      conn.release();
    }
  };
};

export default TryCatchTransaction;

