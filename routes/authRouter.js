const { registerUserCtrl, loginUserCtrl, resetPassword, forgotPasswordCtrl, changeUserPassword, confirmationCode } = require("../controller/authController");


const router = require("express").Router();

router.post("/register", registerUserCtrl)

router.post("/login", loginUserCtrl)

router.post("/changePassWord/:id", changeUserPassword)

router.post("/forgot", forgotPasswordCtrl )

router.post("/confirmationCode", confirmationCode )

router.post("/resetPassWord", resetPassword )







module.exports=router