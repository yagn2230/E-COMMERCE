module.exports = (req) => {
  const isSecure = req.secure === true;
  req.session.cookie.secure = isSecure;
  req.session.cookie.sameSite = isSecure ? 'none' : 'lax';
  req.session.cookie.partitioned = isSecure;
};
