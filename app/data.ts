export const rooms = [
  "Classic King",
  "Premium King",
  "Junior Suite",
  "One Bedroom Suite",
  "Presidential Suite",
];
export const places = [
  "Exterior",
  "Lobby",
  ...rooms,
  "Swimming pool",
  "Dining",
  "Spa",
  "Fitness centre",
  "Winter Garden",
  "Grand Ballroom",
];
export const copy = [
  "Follow the palm-lined drive to the covered entrance on Minto Road.",
  "Explore the marble reception hall, brass screens and lounge seating.",
  "A king bed, quiet workspace and a glass-partitioned bath. IHG lists Classic Rooms at 35–40 m².",
  "A generous king bedroom with a reading lounge beside the windows.",
  "A king bedroom with a connected lounge and coffee table.",
  "A separate living room leads through to the private sleeping area.",
  "A spacious residence with a dining table, private lounge and king bedroom.",
  "Explore the terrace around the temperature-controlled outdoor pool.",
  "Visit a conceptual dining room inspired by the hotel’s five dining venues.",
  "A quiet treatment room with soft lighting and paired spa beds.",
  "Look around the cardio area and free weights.",
  "An open-air garden setting for celebrations and events.",
  "Explore the reception tables and stage of the Ruposhi Bangla Grand Ballroom.",
];
export const money = (x: number) => "BDT " + x.toLocaleString("en-US");
export const day = (n = 0) =>
  new Date(Date.now() + 21600000 + n * 86400000).toISOString().slice(0, 10);
