import User from "../model/user.model.js";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sendEmail from "../utils/sendEmail.js";

const registerUser = async (req, res) => {
  // get data
  const { name, email, password } = req.body;

  // validate
  if (!name || !email || !password) {
    return res.status(400).json({
      message: "All fields are required",
    });
  }
  // chech if user already exist
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        message: "User Alrady Exist!",
      });
    }
    // create a user in database
    const user = await User.create({
      name,
      email,
      password,
    });

    if (!user) {
      return res.status(400).json({
        message: 'User not registered',
      });
    }

    // create a verification token
    const token = crypto.randomBytes(32).toString("hex");

    user.verificationToken = token;

    // save token in db
    await user.save();
    const msg = 'please click on the following link to verify your email:'
    const route = `api/v1/users/verify/${token}`
    await sendEmail(msg, user.email, route)

    res.status(200).json({
      message: "user registered successfully",
      success: true,
    });
  } catch (error) {
    return res.status(400).json({
      message: "User did not registerd!",
      error,
    });
  }
};

const verifyUser = async (req, res) => {
  try {
    //get token from url
    const { token } = req.params;
    // validate
    if (!token) {
      return res.status(400).json({
        message: "Invalid Token",
      });
    }
    // finduser based on token
    const user = await User.findOne({ verificationToken: token });

    if (!user) {
      return res.status(400).json({
        message: "Invalid Token",
      });
    }
    // set isverfied field true
    user.isVerified = true;
    // remove the verification token
    user.verificationToken = undefined;
    // save
    await user.save();

    // return response
    res.status(200).json({
      message: "user verified",
      success: true,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid Token",
      success: false,
    });
  }
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      message: "all fields are required",
    });
  }
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "user not registerd",
      });
    }

    const isMatched = await bcrypt.compare(password, user.password);

    if (!isMatched) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
        // expiresIn : process.env.JWT_EXPIRE_TIME
      }
    );

    const cookieOption = {
      httpOnly: true,
      secure: true,
      maxAge: 24 * 60 * 60 * 1000,
      // maxAge : process.env.JWT_COOKIE_EXPIRE_TIME
    };
    res.cookie("token", token, cookieOption);
    res.status(200).json({
      message: "Loging Successful",
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid login",
      success: false,
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "user not found",
      });
    }
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return res.status(400).json({
      message: "get me failed",
      success: false,
    });
  }
};
const logoutUser = async (req, res) => {
  try {
    res.cookie("token", "", {
      expires: new Date(0),
    });
    res.status(200).json({
      success: true,
      message: "logout successfully",
    });
  } catch (error) {
    return res.status(400).json({
      message: "logout failed",
      success: false,
    });
  }
};
const forgotPassword = async (req, res) => {
  try {
    // get the email
    const { email } = req.body;
    // check email is register or not
    const user = await User.findOne({ email });
    if(!user){
      return res.status(400).json({
        success : false,
        message : 'email is not registerd'
      })
    }

    // genrate a reset token send in the url and save in db also
    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex')
    user.resetPasswordToken = hashedResetToken
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000
    await user.save()
    const msg = 'please click on following link to reset your password'
    const route = `api/v1/users/reset/${resetToken}`
    await sendEmail(msg,user.email, route)
    return res.status(200).json({
      success : true,
      message : 'reset link has been sent check your inbox'
    })
  } catch (error) {
    return res.status(400).json({
      success : false,
      message : 'something went wrong'
    })
  }
};
const resetPassword = async (req, res) => {
  try {
    const {token} = req.params
    const {password} = req.body
    if(!token || !password){
      return res.status(400).json({
        success : false,
        message : 'missing token or password'
      })
    }
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex')
    const user = await User.findOne({
      resetPasswordToken :hashedToken,
      resetPasswordExpires : {$gt :  Date.now()}
    })
    if(!user){
      return res.status(400).json({
        success : false,
        message : 'invalid or expired reset link'
      })
    }
 
    user.password = password
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    await user.save()

    return res.status(200).json({
      success : true,
      message : 'password reset successfully'
    })

  } catch (error) {
    return res.status(400).json({
      done: "password reset failed"
    })
  }
};

export {
  registerUser,
  verifyUser,
  loginUser,
  getMe,
  forgotPassword,
  resetPassword,
  logoutUser,
};
