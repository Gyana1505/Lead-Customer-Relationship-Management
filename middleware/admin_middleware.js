export const isAdmin = (req, res, next) => {
  if (req.user.role_id !== 2) {
    return res.status(403).json({
      message: "Only Company Admin can manage workflows"
    });
  }
  next();
};
