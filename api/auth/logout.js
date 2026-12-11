const {cookie}=require('./_session');module.exports=(req,res)=>{res.setHeader('Set-Cookie',cookie('',0));return res.status(200).json({ok:true})};
