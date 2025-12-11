const books = require("../model/bookModel");
const users = require("../model/userModel");
const stripe = require("stripe")(process.env.StripeSecretKey);

exports.addBookController = async (req, res) => {
  console.log("Inside Add book controller");

  const {
    title,
    author,
    noOfPages,
    imgUrl,
    price,
    dPrice,
    abstract,
    publisher,
    language,
    isbn,
    category,
  } = req.body;
  console.log(
    title,
    author,
    noOfPages,
    imgUrl,
    price,
    dPrice,
    abstract,
    publisher,
    language,
    isbn,
    category
  );

  // console.log(req.files);
  var uploadImages = [];
  req.files.map((item) => uploadImages.push(item.filename));
  console.log(uploadImages);

  const userMail = req.payload;
  console.log(userMail);

  try {
    const existingBook = await books.findOne({ title, userMail });
    if (existingBook) {
      res.status(401).json("You have already added the book");
    } else {
      const newBook = new books({
        title,
        author,
        noOfPages,
        imgUrl,
        price,
        dPrice,
        abstract,
        publisher,
        language,
        isbn,
        category,
        uploadImages,
        userMail,
      });
      await newBook.save();
      res.status(200).json(newBook);
    }
  } catch (error) {
    res.status(500).json(error);
  }
};

// get home books
exports.getHomeBookController = async (req, res) => {
  console.log("Inside Home book cointroller");
  try {
    const homeBooks = await books.find().sort({ _id: -1 }).limit(4);
    res.status(200).json(homeBooks);
  } catch (error) {
    res.status(500).json(error);
  }
};

// get all books - userside
exports.getAllBooksController = async (req, res) => {
  console.log("inside all book controller");

  const searchKey = req.query.search;
  const userMail = req.payload;

  const query = {
    title: { $regex: searchKey, $options: "i" },
    userMail: { $ne: userMail },
  };
  try {
    const allBooks = await books.find(query);
    res.status(200).json(allBooks);
  } catch (error) {
    res.status(500).json(error);
  }
};

// get a book controller
exports.getABookController = async (req, res) => {
  console.log("Inside get a book controller");

  const { id } = req.params;
  console.log(id);

  try {
    const book = await books.findById({ _id: id });
    res.status(200).json(book);
  } catch (error) {
    res.status(500).json(error);
  }
};

// Book Status
exports.getUserBooksController = async (req, res) => {
  console.log("Inside getUserBooks controller");

  const userMail = req.payload;

  try {
    const userBooks = await books.find({ userMail });
    res.status(200).json(userBooks);
  } catch (error) {
    res.status(500).json(error);
  }
};

// delete a user added book
exports.deleteUserAddedBookController = async (req, res) => {
  console.log("Inside Delete a book controller");
  const { id } = req.params;

  try {
    await books.findByIdAndDelete({ _id: id });
    res.status(200).json("Book deleted successfully");
  } catch (error) {
    res.status(500).json(error);
  }
};

// user brought book controller
exports.getUserBroughtBookController = async (req, res) => {
  console.log("Inside user brought controller");
  const userMail = req.payload;
  try {
    const broughtBook = await books.find({ boughtBy: userMail });
    res.status(200).json(broughtBook);
  } catch (error) {
    res.status(500).json(error);
  }
};

// update user profile
exports.updateUserProfileController = async (req, res) => {
  console.log("Inside updateUserProfileController");

  const { username, password, bio, role, profile } = req.body;

  const updateProfile = req.file ? req.file.filename : profile;

  const email = req.payload;

  try {
    const updateUser = await users.findOneAndUpdate(
      { email },
      { username, password, bio, role, profile: updateProfile, email },
      { new: true }
    );
    res.status(200).json(updateUser);
  } catch (error) {
    res.status(500).json(error);
  }
};

// ......................admin.......................

// get all books in admin
exports.getAllBooksAdminController = async (req, res) => {
  console.log("Inside getAllBooksAdminController");

  try {
    const allBooks = await books.find();
    res.status(200).json(allBooks);
  } catch (error) {
    res.status(500).json(error);
  }
};

// update book status
exports.updateBookStatusAdminController = async (req, res) => {
  console.log("Inside updateBookStatusAdminController");

  const { id } = req.params;

  const updateData = { status: "approved" };

  try {
    const approvedBook = await books.findByIdAndUpdate(
      { _id: id },
      updateData,
      { new: true }
    );
    res.status(200).json(approvedBook);
  } catch (error) {
    res.status(500).json(error);
  }
};

// Make Payment
exports.makeBookPaymentController = async (req, res) => {
  console.log("Inside makeBookPaymentController");

  const email = req.payload;
  const {
    _id,
    title,
    author,
    noOfPages,
    imgUrl,
    price,
    dPrice,
    abstract,
    publisher,
    language,
    isbn,
    category,
    uploadImages,
    userMail,
  } = req.body;

  try {
    const updateBookPayment = await books.findByIdAndUpdate(
      { _id },
      {
        title,
        author,
        noOfPages,
        imgUrl,
        price,
        dPrice,
        abstract,
        publisher,
        language,
        isbn,
        category,
        uploadImages,
        status: "sold",
        boughtBy: email,
        userMail,
      },
      { new: true }
    );
    console.log(updateBookPayment);

    const line_items = [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: title,
            description: `${author} | ${publisher}`,
            // images: uploadImages,
            images:[imgUrl],
            metadata: {
              title,
              author,
              noOfPages,
              imgUrl,
              price,
              dPrice,
              abstract,
              publisher,
              language,
              isbn,
              category,
              status: "sold",
              boughtBy: email,
              userMail,
            },
          },
          unit_amount: Math.round(dPrice * 100),
        },
        quantity: 1,
      },
    ];

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      // success_url: "http://localhost:5173/paymentsuccess",
      // cancel_url: "http://localhost:5173/paymenterror",
      success_url: "https://book-store-seven-liard.vercel.app/paymentsuccess",
      cancel_url: "https://book-store-seven-liard.vercel.app/paymenterror",
      line_items,
      mode: "payment",
    });
    console.log(session);
    res.status(200).json({ checkoutSessionUrl: session.url });
  } catch (error) {
    res.status(500).json(error);
  }
};
