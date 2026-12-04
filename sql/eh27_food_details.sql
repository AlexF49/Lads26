-- EH27 food menu: adds lunch, sides and a website link to each night, and fills in the
-- menu from EH27/Food.docx (lunch + dinner tables). Run once in the Supabase SQL editor,
-- after sql/eh27_food.sql. Chefs are left as they are.

alter table eh27_food_nights add column lunch text;
alter table eh27_food_nights add column sides text;
alter table eh27_food_nights add column link text;   -- shown as a "Restaurant website" link

update eh27_food_nights as n
set lunch = v.lunch,
    adults = v.adults,
    sides = v.sides,
    kids = v.kids,
    note = v.note,
    link = v.link,
    updated_at = now()
from (values
  ('2027-07-31'::date, 'N/A',                           'Chicken Schnitzel',        'Creamed Spinach, Honey Glazed Carrots, Fries', null,                null,                                                null),
  ('2027-08-01'::date, 'Quiche Lorraine, Quiche Salmon', 'Sea Bream or Tuna',        'Roasted Cauliflower, Cous Cous',               'Bolognese / Pasta', null,                                                null),
  ('2027-08-02'::date, 'Toastie Day',                    null,                       null,                                           null,                'Eating out',                                        null),
  ('2027-08-03'::date, 'Family Day',                     'Steak Night',              'Hasselback Potatoes, Almond Fine Beans',      'Pizza',             null,                                                null),
  ('2027-08-04'::date, 'Out',                            null,                       null,                                           null,                'Eating out — Restaurante 2 Passos, Praia do Ancão', 'https://restaurante2passos.com/'),
  ('2027-08-05'::date, 'Sausage Rolls',                  'BBQ or Prawns',            'Quinoa Salad, Green Salad',                    null,                null,                                                null),
  ('2027-08-06'::date, 'Leftovers!',                     'Salmon En-Croute or Tuna', 'Wild Rice, Asparagus',                         'Chicken Nuggets',   null,                                                null)
) as v(day, lunch, adults, sides, kids, note, link)
where n.day = v.day;
