const mongoose = require("mongoose");
const Joi = require("joi");
const jwt = require("jsonwebtoken");

const UserSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            trim: true,
            minLength: 2,
            maxLength: 100,
        },
        phoneNumber: {
            type: String,
            required: true,
            minLength: 10,
        }, 
        email: {
            type: String,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            trim: true,
            minLength: 8,
        },
        passwordChangedAt: Date,
        code: {
            type: Number
        },
        isCode: {
            type: Number,
            default: null
        }
    },
    {
        timestamps: true // تأكد من أن هذه القيمة صحيحة
    }
);


const User = mongoose.model("User", UserSchema);

const validateRegisterUser = (obj) => {
  const schema = Joi.object({
    username: Joi.string().trim().min(2).max(100).required(),
    phoneNumber: Joi.string().trim().min(10).required(),
    email: Joi.string().trim().email().required(), // إضافة التحقق من البريد الإلكتروني
    password: Joi.string().trim().min(8).required()
  });

  return schema.validate(obj);
};



const validateLoginUser = (obj) => {
  const schema = Joi.object({
    password: Joi.string().trim().min(8).required(),
    phoneNumber: Joi.string().trim().min(10).required(),
})
    return schema.validate(obj);
};

const validateconfirmationCode = (obj) => {
  const schema = Joi.object({
    code: Joi.number().required(),
  });

  return schema.validate(obj);
};


module.exports={
    validateRegisterUser,
    validateLoginUser,
    validateconfirmationCode,
    User
}