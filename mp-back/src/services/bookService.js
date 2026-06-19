// Simulamos una base de datos
let books = [{ id: 1, title: "El Aleph", author: "Borges" }];

export const getAllBooks = () => books;

export const createBook = (data) => {
  const newBook = { id: Date.now(), ...data };
  books.push(newBook);
  return newBook;
};
