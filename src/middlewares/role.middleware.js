export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).send({
        success: false,
        message: "Please login first!",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).send({
        success: false,
        message: "You do not have permission!",
      });
    }

    next();
  };
};