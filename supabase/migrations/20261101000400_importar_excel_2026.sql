-- Importa el histórico del Excel Gastos_e_Ingresos_2026 (127 movimientos).
-- Ejecutar UNA sola vez y después de 20261101000300_categorias_del_excel.sql y 20261101000350_tipo_gasto.sql.
-- YA EJECUTADA (en una versión sin tipo_gasto): no repetir, duplicaría los movimientos.
-- Se omite la fila "Saldo inicial": los apuntes no reflejan el banco.
-- Asume un único usuario en auth.users.

begin;

do $$
begin
  if (select count(*) from auth.users) <> 1 then
    raise exception 'Se esperaba exactamente un usuario';
  end if;
end $$;

insert into public.movimientos (user_id, tipo, categoria_id, importe_centimos, fecha, descripcion, tipo_gasto)
select c.user_id, v.tipo, c.id, v.centimos, v.fecha, v.descripcion, v.tipo_gasto
from (values
  ('2026-08-30'::date, 'gasto', 'Supermercado', 1008, 'Caja Cervezas', 'deseo'),
  ('2026-08-31'::date, 'gasto', 'Supermercado', 7104, 'Compra Día', 'necesidad'),
  ('2026-08-31'::date, 'gasto', 'Hogar y Compras', 2505, 'Compra Chino', 'necesidad'),
  ('2026-08-31'::date, 'gasto', 'Suscripciones y Software', 1360, 'Splice', 'deseo'),
  ('2026-09-01'::date, 'gasto', 'Vivienda', 63500, 'Alquiler', 'fijo'),
  ('2026-09-01'::date, 'gasto', 'Transporte', 1000, 'Abono Joven Metro', 'necesidad'),
  ('2026-09-01'::date, 'ingreso', 'Regalos', 10000, 'Gasolina Madre', null),
  ('2026-09-02'::date, 'gasto', 'Restauración', 165, 'Café ICADE', 'deseo'),
  ('2026-09-02'::date, 'gasto', 'Supermercado', 185, 'Papel Cocina', 'necesidad'),
  ('2026-09-02'::date, 'gasto', 'Restauración', 1000, 'Cena Tortilla', 'deseo'),
  ('2026-09-03'::date, 'gasto', 'Restauración', 165, 'Café ICADE', 'deseo'),
  ('2026-09-03'::date, 'gasto', 'Restauración', 140, 'Cafe ICADE', 'deseo'),
  ('2026-09-04'::date, 'gasto', 'Restauración', 165, 'Cafe ICADE', 'deseo'),
  ('2026-09-04'::date, 'gasto', 'Facturas y Suministros', 750, 'Wifi', 'fijo'),
  ('2026-09-04'::date, 'gasto', 'Restauración', 1000, 'Cena Sirio', 'deseo'),
  ('2026-09-05'::date, 'gasto', 'Restauración', 1100, 'Tiki Taco', 'deseo'),
  ('2026-09-06'::date, 'gasto', 'Supermercado', 2718, 'Compra Día', 'necesidad'),
  ('2026-09-06'::date, 'gasto', 'Ocio y Entretenimiento', 600, 'Roblox', 'deseo'),
  ('2026-09-07'::date, 'gasto', 'Supermercado', 612, 'Compra Día', 'necesidad'),
  ('2026-09-09'::date, 'gasto', 'Transporte', 350, 'Uber', 'deseo'),
  ('2026-09-10'::date, 'gasto', 'Restauración', 1094, 'Burger King', 'deseo'),
  ('2026-09-10'::date, 'gasto', 'Ocio y Entretenimiento', 1000, 'Afterwork', 'deseo'),
  ('2026-09-11'::date, 'gasto', 'Supermercado', 4240, 'Compra Mercadona', 'necesidad'),
  ('2026-09-12'::date, 'gasto', 'Supermercado', 1044, 'Pescadería', 'necesidad'),
  ('2026-09-12'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Padre', null),
  ('2026-09-12'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Madre', null),
  ('2026-09-14'::date, 'gasto', 'Suscripciones y Software', 611, 'OpenRouter', 'deseo'),
  ('2026-09-15'::date, 'gasto', 'Restauración', 340, 'Café ICADE', 'deseo'),
  ('2026-09-16'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-17'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-17'::date, 'gasto', 'Supermercado', 371, 'Compra Día', 'necesidad'),
  ('2026-09-18'::date, 'gasto', 'Restauración', 370, 'Cerveza', 'deseo'),
  ('2026-09-18'::date, 'gasto', 'Suscripciones y Software', 350, 'Spotify', 'fijo'),
  ('2026-09-18'::date, 'gasto', 'Restauración', 1349, 'Burger King', 'deseo'),
  ('2026-09-19'::date, 'gasto', 'Restauración', 1950, 'Comida Granada', 'deseo'),
  ('2026-09-19'::date, 'gasto', 'Restauración', 580, 'Helado', 'deseo'),
  ('2026-09-19'::date, 'gasto', 'Restauración', 2760, 'Sitarilla Granada', 'deseo'),
  ('2026-09-19'::date, 'gasto', 'Facturas y Suministros', 746, 'Factura Luz', 'fijo'),
  ('2026-09-20'::date, 'gasto', 'Restauración', 670, 'Tapas Carmela', 'deseo'),
  ('2026-09-20'::date, 'gasto', 'Restauración', 650, 'Kebab Marchica', 'deseo'),
  ('2026-09-21'::date, 'gasto', 'Restauración', 140, 'Café ICADE', 'deseo'),
  ('2026-09-21'::date, 'gasto', 'Restauración', 920, 'Menú ICADE', 'necesidad'),
  ('2026-09-21'::date, 'gasto', 'Supermercado', 2654, 'Compra Día', 'necesidad'),
  ('2026-09-22'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-23'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-23'::date, 'gasto', 'Transporte', 3959, 'Avión Madrid Málaga', 'deseo'),
  ('2026-09-23'::date, 'gasto', 'Transporte', 2301, 'BlaBlaCar Málaga Madrid', 'deseo'),
  ('2026-09-23'::date, 'gasto', 'Suscripciones y Software', 499, 'Amazon Prime', 'fijo'),
  ('2026-09-24'::date, 'gasto', 'Restauración', 440, 'Bocadillo ICADE', 'deseo'),
  ('2026-09-25'::date, 'gasto', 'Regalos y Compromisos', 1948, 'Regalo Jesús', 'deseo'),
  ('2026-09-25'::date, 'gasto', 'Restauración', 480, 'Desayuno ENRO', 'deseo'),
  ('2026-09-25'::date, 'gasto', 'Servicios y Cuidados', 720, 'Tintorería', 'necesidad'),
  ('2026-09-25'::date, 'gasto', 'Suscripciones y Software', 250, 'Uber One', 'deseo'),
  ('2026-09-25'::date, 'gasto', 'Restauración', 1200, 'Cena Bar Manolo', 'deseo'),
  ('2026-09-26'::date, 'gasto', 'Supermercado', 260, 'Carnicería Lomo', 'necesidad'),
  ('2026-09-26'::date, 'gasto', 'Supermercado', 395, 'Suavizante PrimaPrix', 'necesidad'),
  ('2026-09-26'::date, 'gasto', 'Supermercado', 2604, 'Compra Mercadona', 'necesidad'),
  ('2026-09-26'::date, 'gasto', 'Hogar y Compras', 125, 'Aceitera Chino', 'necesidad'),
  ('2026-09-26'::date, 'gasto', 'Transporte', 3390, 'Trenes Valladolid', 'deseo'),
  ('2026-09-28'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-28'::date, 'gasto', 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-29'::date, 'gasto', 'Facturas y Suministros', 750, 'Wifi', 'fijo'),
  ('2026-09-29'::date, 'gasto', 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-09-30'::date, 'gasto', 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-09-30'::date, 'gasto', 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-09-30'::date, 'gasto', 'Transporte', 1000, 'Abono Joven Metro', 'necesidad'),
  ('2026-09-30'::date, 'gasto', 'Transporte', 8620, '10 Viajes Salamanca Madrid', 'deseo'),
  ('2026-09-30'::date, 'gasto', 'Suscripciones y Software', 1394, 'Splice', 'deseo'),
  ('2026-09-30'::date, 'ingreso', 'Nómina', 184816, 'Nómina Septiembre MS', null),
  ('2026-10-01'::date, 'gasto', 'Vivienda', 63500, 'Alquiler', 'fijo'),
  ('2026-10-01'::date, 'gasto', 'Restauración', 945, 'Cena KFC', 'deseo'),
  ('2026-10-02'::date, 'gasto', 'Restauración', 455, 'Desayuno ICADE', 'deseo'),
  ('2026-10-02'::date, 'gasto', 'Regalos y Compromisos', 2500, 'Regalo Promociones MS', 'deseo'),
  ('2026-10-03'::date, 'gasto', 'Ocio y Entretenimiento', 2420, 'Fiesta Salamanca', 'deseo'),
  ('2026-10-04'::date, 'gasto', 'Restauración', 909, 'Rosquillas Ledesma', 'deseo'),
  ('2026-10-04'::date, 'gasto', 'Supermercado', 1072, 'Compra Día', 'necesidad'),
  ('2026-10-04'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Madre', null),
  ('2026-10-04'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Padre', null),
  ('2026-10-05'::date, 'gasto', 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-10-05'::date, 'gasto', 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-10-05'::date, 'gasto', 'Ocio y Entretenimiento', 195, 'Juego Steam', 'deseo'),
  ('2026-10-07'::date, 'gasto', 'Suscripciones y Software', 549, 'Google AI Pro', 'deseo'),
  ('2026-10-10'::date, 'gasto', 'Restauración', 360, 'Merienda Tarifa', 'deseo'),
  ('2026-10-11'::date, 'gasto', 'Restauración', 700, 'Cena Sushi', 'deseo'),
  ('2026-10-12'::date, 'gasto', 'Transporte', 2801, 'Tren Madrid Málaga 2 dic', 'deseo'),
  ('2026-10-12'::date, 'gasto', 'Transporte', 3773, 'Tren Málaga Madrid 8 dic', 'deseo'),
  ('2026-10-12'::date, 'ingreso', 'Regalos', 3700, 'Bizum Tren Mami', null),
  ('2026-10-13'::date, 'gasto', 'Supermercado', 1768, 'Compra Carrefour', 'necesidad'),
  ('2026-10-13'::date, 'gasto', 'Supermercado', 3513, 'Compra Mercadona', 'necesidad'),
  ('2026-10-14'::date, 'gasto', 'Supermercado', 249, 'Gel de Baño', 'necesidad'),
  ('2026-10-14'::date, 'gasto', 'Transporte', 1699, 'Tren Madrid Malaga 28 oct', 'deseo'),
  ('2026-10-14'::date, 'gasto', 'Transporte', 3349, 'Blabla Malaga Madrid 2 nov', 'deseo'),
  ('2026-10-16'::date, 'gasto', 'Facturas y Suministros', 1564, 'Gas Agosto y Septiembre', 'fijo'),
  ('2026-10-16'::date, 'gasto', 'Ocio y Entretenimiento', 482, 'Juego Steam', 'deseo'),
  ('2026-10-16'::date, 'gasto', 'Restauración', 2900, 'Cena Restaurante Cazorla', 'deseo'),
  ('2026-10-17'::date, 'gasto', 'Transporte', 100, 'Bicimad', 'necesidad'),
  ('2026-10-17'::date, 'gasto', 'Supermercado', 2199, 'Compra Mercadona', 'necesidad'),
  ('2026-10-17'::date, 'gasto', 'Supermercado', 1150, 'Compra PrimaPrix', 'necesidad'),
  ('2026-10-17'::date, 'gasto', 'Restauración', 1720, 'Cena Drunken Duck', 'deseo'),
  ('2026-10-18'::date, 'gasto', 'Restauración', 2210, 'Comida Ramen', 'deseo'),
  ('2026-10-18'::date, 'gasto', 'Facturas y Suministros', 2662, 'Factura Luz', 'fijo'),
  ('2026-10-18'::date, 'gasto', 'Restauración', 1300, 'Cena Tapeo', 'deseo'),
  ('2026-10-20'::date, 'gasto', 'Suscripciones y Software', 1000, 'Server Minecraft', 'deseo'),
  ('2026-10-21'::date, 'gasto', 'Restauración', 280, 'Montadito Tortilla', 'deseo'),
  ('2026-10-22'::date, 'gasto', 'Facturas y Suministros', 356, 'Factura Luz Fin Octopus', 'fijo'),
  ('2026-10-22'::date, 'gasto', 'Suscripciones y Software', 499, 'Amazon Prime', 'fijo'),
  ('2026-10-22'::date, 'gasto', 'Supermercado', 720, 'Fruteria', 'necesidad'),
  ('2026-10-24'::date, 'gasto', 'Restauración', 2640, 'Cena Salamanca', 'deseo'),
  ('2026-10-24'::date, 'gasto', 'Restauración', 750, 'McDonalds', 'deseo'),
  ('2026-10-25'::date, 'gasto', 'Restauración', 1300, 'Kebab', 'deseo'),
  ('2026-10-25'::date, 'gasto', 'Hogar y Compras', 888, 'Pedido Shein', 'deseo'),
  ('2026-10-25'::date, 'gasto', 'Regalos y Compromisos', 1000, 'Regalo Isabel', 'deseo'),
  ('2026-10-25'::date, 'gasto', 'Regalos y Compromisos', 1103, 'Regalo Irene', 'deseo'),
  ('2026-10-25'::date, 'ingreso', 'Regalos', 3500, 'Bizum Tren Mami', null),
  ('2026-10-27'::date, 'gasto', 'Restauración', 1060, 'Tiki Tako', 'deseo'),
  ('2026-10-27'::date, 'gasto', 'Restauración', 440, 'Galleta Postre', 'deseo'),
  ('2026-10-28'::date, 'gasto', 'Suscripciones y Software', 1800, 'Claude Pro', 'deseo'),
  ('2026-10-28'::date, 'gasto', 'Transporte', 9453, 'Avion Madrid Malaga 29oct', 'deseo'),
  ('2026-10-28'::date, 'gasto', 'Transporte', 4041, 'Avion Madrid Malaga 3 dic', 'deseo'),
  ('2026-10-28'::date, 'ingreso', 'Reembolsos', 1699, 'Devolución Tren Madrid Malaga 28oct', null),
  ('2026-10-28'::date, 'ingreso', 'Reembolsos', 9400, 'Bizum Avion Madrid Malaga', null),
  ('2026-10-28'::date, 'ingreso', 'Reembolsos', 2381, 'Devolución Tren Madrid Malaga 2 dic', null),
  ('2026-10-30'::date, 'ingreso', 'Nómina', 184816, 'Nómina Octubre MS', null),
  ('2026-10-31'::date, 'gasto', 'Servicios y Cuidados', 1200, 'Peluquería', 'necesidad'),
  ('2026-10-31'::date, 'gasto', 'Supermercado', 3800, 'Carnicería Barbacoa', 'deseo'),
  ('2026-11-01'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Madre', null),
  ('2026-11-01'::date, 'ingreso', 'Regalos', 20000, 'Ayuda Padre', null)
) as v(fecha, tipo, categoria, centimos, descripcion, tipo_gasto)
join public.categorias c
  on c.tipo = v.tipo and c.nombre = v.categoria;

-- Debe ser 127; si no, falta alguna categoría y hay que revisar antes de confirmar.
do $$
begin
  if (select count(*) from public.movimientos where fecha between '2026-08-30' and '2026-11-01') < 127 then
    raise exception 'Faltan movimientos: revisa las categorías';
  end if;
end $$;

commit;
