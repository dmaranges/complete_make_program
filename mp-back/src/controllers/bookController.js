import * as bookService from "../services/bookService.js";

export const getBooks = (req, res) => {
  const books = bookService.getAllBooks();
  res.json(books);
};

export const postBook = (req, res) => {
  try {
    const newBook = bookService.createBook(req.body);
    res.status(201).json(newBook);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
