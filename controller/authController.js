const asyncHandler = require("express-async-handler");
const nodemailer = require('nodemailer');
const bcrypt = require("bcryptjs");
const jwt = require ("jsonwebtoken")
const { validateRegisterUser, User, validateLoginUser,validateconfirmationCode } = require("../models/Auth");
require("dotenv").config();

const createToken=(payload)=>
    jwt.sign({userId:payload}, process.env.JWT_SECRET, {
        expiresIn:"90d" , 
    })





/**---------------------------------
 * @desc  register
 * @api   /api/auth/register
 * @method post
 * @access public
 ---------------------------------*/
module.exports.registerUserCtrl=asyncHandler(async(req,res)=>{
    const {error}=validateRegisterUser(req.body)
    if(error)
    {
        return res.status(400).json({ message: error.details[0].message });
    }

    let user = await User.findOne({
    $or: [
        { phoneNumber: req.body.phoneNumber },
        { email: req.body.email }
    ]
    });

   if (user)
    {
    return res.status(400).json({ message: "You already exist" });
    }


    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    user = await User.create({
    username: req.body.username,
    email:req.body.email,
    phoneNumber: req.body.phoneNumber,
    password: hashedPassword,
    })

    await user.save()

    const token = createToken(user._id)
    res.status(201).json({message:"قمت بالتسجيل بنجاح",
        user: {
      _id: user._id,
      username: user.username,
      phoneNumber: user.phoneNumber,
    },token
    })
})


/**---------------------------------
 * @desc  login
 * @api   /api/auth/login
 * @method post
 * @access public
 ---------------------------------*/
 module.exports.loginUserCtrl = asyncHandler(async (req, res) => {
  const { error } = validateLoginUser(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  const user = await User.findOne({phoneNumber:req.body.phoneNumber})
  if (!user || await bcrypt.compare(req.body.password,user.password))
  {
    return res
      .status(400)
      .json({ message: "invalid phone number or password" });
  }

    const token = createToken(user._id)


  res.status(200).json({
    message: "You login successfully",
    user: {
      _id: user._id,
      username: user.username,
      phoneNumber: user.phoneNumber,
    },token
  });
})

// module.exports.changeUserPassword = asyncHandler(async(req,res)=>{
//     const document = await User.findByIdAndUpdate(req.params.id,
//         {
//             password: await bcrypt.hash(req.body.password, salt),
//             passwordChangedAt: Date.now()
//         },
//         {
//             new:true,
//         }
//     )

//     if(!document)
//     {
//         return res.status(404).json({ message:'No document for this id' `${req.params.id}`});
//     }

//     res.status(200).json({data: document})
// })
 module.exports.changeUserPassword = async (req, res) => {
    const userId = req.params.id; // الحصول على id من المسار
    const newPassword = req.body.newPassword; // افترض أنك ترسل كلمة المرور الجديدة في جسم الطلب

    // تحقق من وجود كلمة المرور الجديدة
    if (!newPassword) {
        return res.status(400).json({ message: "New password is required" });
    }

    try {
        // تشفير كلمة المرور الجديدة
        const hashedPassword = await bcrypt.hash(newPassword, 10); // 10 هو عدد جولات التشفير

        // تحديث كلمة المرور في قاعدة البيانات
        const user = await User.findByIdAndUpdate(userId, { password: hashedPassword, passwordChangedAt:Date.now() }, { new: true });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

    return res.status(200).json({
    passwordChangedAt: new Date(), 
    message: "Password changed successfully for user ID: " + userId
});
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "An error occurred while changing the password" });
    }
};



module.exports.protect= asyncHandler(async(req,res)=>{
    //1) check if token exist, if exist get 
    let token
    if(req.headers.authorization && req.headers.authorization.startsWith('Bearer')){
        token=req.headers.authorization.split(" ")[1];
        console.log(token)
    }
    if(!token)
    {
        return res.status(401).json({message: "You are not login, please login to get access this route" })
    }
    //2) verify token 

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    console.log(decoded)

    //3) check if user exist 
    const currentUser=await User.findById(decoded.userId)
    if(!currentUser)
    {
        return res.status(401).json({message: "The user that belong tothis token does no longer exist" })

    } 
    //4) check if user change his password after token created
    //مشان اذا المستخدم غير كلمة سرو ما حدا يقدر يدخل بالتوكن القديم 

  })

  /**---------------------------------
 * @desc  forgot
 * @api   /api/auth/forgot
 * @method post
 * @access public
 ---------------------------------*/

  module.exports.forgotPasswordCtrl = asyncHandler(async(req,res)=>{
    const user= await User.findOne({email:req.body.email})
    if (!user)
    {
        res.status(404).json({message:'this user is not found'})
    }

    //create code
    const Code = parseInt(Math.floor(1000 + Math.random() * 9000));
    user.isCode=Code
    await user.save()

    const transporter = nodemailer.createTransport({
        service: 'gmail', 
        auth: {
            user: process.env.USER_EMAIL,
            pass: process.env.USER_PASS
        }
    });


    const mailOptions={
        from:process.env.USER_EMAIL,
        to:user.email,
        subject:"Reset password",
        html:`<div>
                <h4>Click on the link below to reset your password</h4>
                <p>${Code}</p>
            </div>`
    }

    transporter.sendMail(mailOptions,function(error,success){
        if (error)
        {
            console.log(error)
            res.status(500).json({message:'something went wrong'})
        }
        else
        {
            console.log("Email sent: " + success.response)
            return res.status(200).json({message:'Email sent'})
        }
    })

})




module.exports.confirmationCode=asyncHandler(async(req,res)=>{
    const { email, code } = req.body;

    // البحث عن المستخدم باستخدام البريد الإلكتروني
    const user = await User.findOne({ email });
    if (!user) {
        return res.status(404).json({ message: 'this user is not found'});
    }

    const {error}=validateconfirmationCode(req.body)
    if (error)
    {
        res.status(400).json({message:'error in the code '})
    }

    // التحقق من الرمز
    if (user.isCode !== parseInt(code)) {
        return res.status(400).json({ message: 'this code is not valid' });
    }



    user.isCode=null
    await user.save()
    return res.status(200).json({ message: 'successfully, You can reset password ' });

})


module.exports.resetPassword=asyncHandler(async(req,res)=>{

    const { email, newPassword} = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(404).json({ message: 'هذا المستخدم غير موجود' });
    }


    // تشفير كلمة المرور الجديدة
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // تحديث كلمة المرور في قاعدة البيانات
    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({ message: 'تم تحديث كلمة المرور بنجاح' });

})



