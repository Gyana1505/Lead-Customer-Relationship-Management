export const isSuper = (req, res, next) => {
  if (req.user.role_id !== 1) {
    return res.status(403).json({
      message: "Only supper Admin can access"
    });
  }
  next();
};