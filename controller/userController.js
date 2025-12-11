const users = require("../model/userModel");
const jwt = require("jsonwebtoken");

// register
exports.registerController = async (req, res) => {
  console.log("inside register controller");
  const { username, password, email } = req.body;
  console.log(username, password, email);

  // logic
  try {
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      res.status(404).json("User Already Exists.....Please login!!!");
    } else {
      const newUser = new users({
        username,
        email,
        password,
      });
      await newUser.save();
      res.status(200).json(newUser);
    }
  } catch (error) {
    res.status(500).json(error);
  }
};

// login
exports.loginController = async (req, res) => {
  console.log("inside login controller");
  const { password, email } = req.body;
  console.log(password, email);

  // logic
  try {
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      if (existingUser.password == password) {
        const token = jwt.sign(
          { userMail: existingUser.email, role: existingUser.role },
          process.env.JWTSecretKey
        );
        res.status(200).json({ existingUser, token });
      } else {
        res.status(401).json("Invalid Credentials");
      }
    } else {
      res.status(404).json("User Not Found... Please Register!!!");
    }
  } catch (error) {
    res.status(500).json(error);
  }
};

// Google Login
exports.googleLoginController = async (req, res) => {
  console.log("inside googleLoginController");
  const { password, email, username, profile } = req.body;
  console.log(password, email, username, profile);

  // logic
  try {
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      const token = jwt.sign(
        { userMail: existingUser.email, role: existingUser.role },
        process.env.JWTSecretKey
      );
      res.status(200).json({ existingUser, token });
    } else {
      const newUser = new users({
        username,
        email,
        password,
        profile,
      });
      await newUser.save();
      const token = jwt.sign(
        { userMail: newUser.email, role: existingUser.role },
        process.env.JWTSecretKey
      );
      res.status(200).json({ existingUser: newUser, token });
    }
  } catch (error) {
    res.status(500).json(error);
  }
};

// get all users

exports.getAllUserAdminController = async (req, res) => {
  console.log("inside getAllUserAdminController");
  const userMail = req.payload;
  try {
    const allUsers = await users.find({ email: { $ne: userMail } });
    res.status(200).json(allUsers);
  } catch (error) {
    res.status(500).json(error);
  }
};

// update admin profile
exports.updateAdminProfileController = async (req, res) => {
  console.log("Inside updateAdminProfileController");

  const { username, password, profile } = req.body;

  const updateProfile = req.file ? req.file.filename : profile;

  const email = req.payload;
  const role = req.role;

  try {
    const updateAdmin = await users.findOneAndUpdate(
      { email },
      { username, password, role, profile: updateProfile, email },
      { new: true }
    );
    res.status(200).json(updateAdmin);
  } catch (error) {
    res.status(500).json(error);
  }
};
