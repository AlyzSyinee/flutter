const {authenticated}=require('./_session');module.exports=(req,res)=>res.status(200).json({authenticated:authenticated(req)});
