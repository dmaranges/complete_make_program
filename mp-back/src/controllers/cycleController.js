import * as cycleService from "../services/cycleService.js";

export const getCycles = (req, res) => {
  const cycles = cycleService.getAllCycles(req.body);
  res.json(cycles);
};

export const getCycle = (req, res) => {
  const cycle = cycleService.getCycle(req.body.id);
  res.json(cycle);
};

export const postCycle = (req, res) => {
  try {
    const newCycle = cycleService.createCycle(req.body);
    res.status(201).json(newCycle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
