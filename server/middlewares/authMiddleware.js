const jwt = require("jsonwebtoken");

const verifyJwt = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).send({ error: true, message: "unauthorized access" });
  }

  const token = authorization.split(" ")[1];

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (error, decoded) => {
    if (error) {
      return res.status(401).send({ error: true, message: "unauthorized access" });
    }

    req.decoded = decoded;
    next();
  });
};

const attachCurrentUser = (usersCollection) => {
  return async (req, res, next) => {
    const email = req.decoded?.email;

    if (!email) {
      return res.status(401).send({ error: true, message: "unauthorized access" });
    }

    const user = await usersCollection.findOne({ email });

    if (!user) {
      return res.status(404).send({ error: true, message: "user not found" });
    }

    req.currentUser = user;
    next();
  };
};

const verifyRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.currentUser?.role;
    const isBlocked = req.currentUser?.status === "blocked";

    if (isBlocked) {
      return res.status(403).send({ error: true, message: "account is blocked" });
    }

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).send({ error: true, message: "forbidden access" });
    }

    next();
  };
};

module.exports = { verifyJwt, attachCurrentUser, verifyRoles };