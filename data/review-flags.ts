/**
 * Readings a person should confirm. Nothing here is shown as a policy.
 */
export const reviewFlags = [
  {
    topic: "Extra toppings",
    note: "“Each extra topping +3 / +3.50” is printed under Cheese, aligned with the 16\" and 18\" columns. It is stored as +$3.00 on a 16\" and +$3.50 on an 18\". The menu does not list topping choices, and it does not say whether that charge applies to Gigio’s Special, Vegetarian, or Meat Lovers.",
  },
  {
    topic: "Party pizza minimum",
    note: "The menu says “minimum order of 3 pizzas.” It does not say whether sizes or varieties can be combined to reach 3.",
  },
  {
    topic: "Party pizza servings",
    note: "No slice count or guest count is printed for 16\" or 18\" pizzas, or for the 14\" Nutella pizza.",
  },
  {
    topic: "Side piece counts",
    note: "Mozzarella sticks (50 / 100 pieces), chicken tenders (30 / 60 pieces), and chicken wings (50 / 100 pieces, Buffalo or BBQ) are printed on the line under the half-pan / full-pan prices. Those counts are treated as half pan / full pan.",
  },
  {
    topic: "Sandwich trays",
    note: "Trays are “cut slider-size, by the dozen,” with a minimum of 2 dozen per item. The menu does not say how many guests a dozen serves.",
  },
  {
    topic: "Taco bar servings",
    note: "Half tray and full tray prices are printed. No guest count is printed. The include line lists rice, beans, lettuce, tomato, cilantro, cheese, and sour cream.",
  },
  {
    topic: "Pollo chopped salad",
    note: "The printed description ends at “Grilled chicken, bacon, blue cheese, penne, raisins.” It may be abbreviated. It was not expanded from the regular online menu.",
  },
  {
    topic: "Salad dressings",
    note: "Italian, Ranch, Caesar, and Balsamic Vinaigrette are listed once for the salad section. Caesar’s item description also says “caesar dressing.” The menu does not assign a default dressing to Garden or Pollo.",
  },
  {
    topic: "Delivery fees",
    note: "The menu says additional fees apply outside the delivery radius and does not list the amounts or a mileage radius.",
  },
  {
    topic: "Same-day orders",
    note: "The menu says Gigio’s will do their best to accommodate same-day catering orders. That is not a guaranteed cutoff or a promised lead time.",
  },
  {
    topic: "Hours",
    note: "Business hours are not on the catering menu and are not stored as verified information.",
  },
  {
    topic: "Regular menu vs catering menu",
    note: "Gigio’s public restaurant menu uses different prices. This app uses the catering menu only.",
  },
] as const;
