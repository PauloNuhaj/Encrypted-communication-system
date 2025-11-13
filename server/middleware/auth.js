const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Marrim token-in nga header Authorization
  const token = req.header('Authorization')?.replace('Bearer ', '');
  console.log('Auth middleware token:', token);
  if (!token) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  try {
    // Dekodojmë token-in me çelësin sekret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('🧪 decoded token:', decoded);

    // Vendosim ID e përdoruesit në req.user
    req.user = { id: decoded.userId };
    

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token is not valid' });
  }
};