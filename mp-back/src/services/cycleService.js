// Simulamos una base de datos
let cycles = [
  {
    id: 1,
    group_id: 1,
    tree: "manada",
    startDate: "ayer",
    finishDate: "mañana",
    schedules: [1, 2],
  },
];

let schedules = [
  {
    id: 1,
    date: "hoy",
    activities: [1, 2],
  },
  {
    id: 2,
    date: "ayer",
    activities: [3],
  },
];

let activities = [
  {
    id: 1,
    title: "El Aleph",
    goals: ["a", "b", "c"],
    place: "Borges",
    materials: "algunos",
    description: "una descripcion",
    close: "cieere",
    resources: "recursos",
  },
  {
    id: 2,
    title: "El Alep2h",
    goals: ["a", "b", "c"],
    place: "Borges",
    materials: "algunos",
    description: "una descripcion",
    close: "cieere",
    resources: "recursos",
  },
  {
    id: 3,
    title: "El Aleph3",
    goals: ["a", "b", "c"],
    place: "Borges",
    materials: "algunos",
    description: "una descripcion",
    close: "cieere",
    resources: "recursos",
  },
];

const checkGrouoAndTree = (group_id, tree) => {
  const isGroupIdValid =
    typeof group_id === "number" && Number.isInteger(group_id);
  const isTreeValid = typeof tree === "string" && tree.trim().length > 0;
  return !isGroupIdValid || !isTreeValid;
};

export const getAllCycles = (data) => {
  const { group_id, tree } = data;
  if (checkGrouoAndTree(group_id, tree)) {
    return {
      success: false,
      message: "'group_id' debe ser un entero y 'tree' un texto no vacío.",
    };
  }
  cycles.filter((cycle) => {
    cycle.group_id === group_id && cycle.tree === tree;
  });
  return { success: true, data: cycles };
};

export const getCycle = (id) => {
  cycles.find((cycle) => {
    cycle.id === id;
  });
  return { success: true, data: cycles };
};

export const createCycle = (data) => {
  const { group_id, tree } = data;
  if (checkGrouoAndTree(group_id, tree)) {
    return {
      success: false,
      message: "'group_id' debe ser un entero y 'tree' un texto no vacío.",
    };
  }

  const newCycle = { id: Date.now(), ...data };
  cycles.push(newCycle);
  return { success: true, data: newCycle };
};

export const updateCycle = (data) => {};

//objetivos lugar materiales desarrollo cierre recursos
