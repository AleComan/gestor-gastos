-- Rellena el tipo de gasto de los 113 gastos ya importados del Excel (requiere 20261101000350_tipo_gasto.sql).
-- Casa cada apunte por fecha, categoría, importe y descripción; solo toca los que aún no tienen tipo.
-- Se puede repetir sin efecto.

begin;

update public.movimientos m
set tipo_gasto = v.tipo_gasto
from (values
  ('2026-08-30'::date, 'Supermercado', 1008, 'Caja Cervezas', 'deseo'),
  ('2026-08-31'::date, 'Hogar y Compras', 2505, 'Compra Chino', 'necesidad'),
  ('2026-08-31'::date, 'Supermercado', 7104, 'Compra Día', 'necesidad'),
  ('2026-08-31'::date, 'Suscripciones y Software', 1360, 'Splice', 'deseo'),
  ('2026-09-01'::date, 'Transporte', 1000, 'Abono Joven Metro', 'necesidad'),
  ('2026-09-01'::date, 'Vivienda', 63500, 'Alquiler', 'fijo'),
  ('2026-09-02'::date, 'Restauración', 165, 'Café ICADE', 'deseo'),
  ('2026-09-02'::date, 'Restauración', 1000, 'Cena Tortilla', 'deseo'),
  ('2026-09-02'::date, 'Supermercado', 185, 'Papel Cocina', 'necesidad'),
  ('2026-09-03'::date, 'Restauración', 140, 'Cafe ICADE', 'deseo'),
  ('2026-09-03'::date, 'Restauración', 165, 'Café ICADE', 'deseo'),
  ('2026-09-04'::date, 'Facturas y Suministros', 750, 'Wifi', 'fijo'),
  ('2026-09-04'::date, 'Restauración', 165, 'Cafe ICADE', 'deseo'),
  ('2026-09-04'::date, 'Restauración', 1000, 'Cena Sirio', 'deseo'),
  ('2026-09-05'::date, 'Restauración', 1100, 'Tiki Taco', 'deseo'),
  ('2026-09-06'::date, 'Ocio y Entretenimiento', 600, 'Roblox', 'deseo'),
  ('2026-09-06'::date, 'Supermercado', 2718, 'Compra Día', 'necesidad'),
  ('2026-09-07'::date, 'Supermercado', 612, 'Compra Día', 'necesidad'),
  ('2026-09-09'::date, 'Transporte', 350, 'Uber', 'deseo'),
  ('2026-09-10'::date, 'Ocio y Entretenimiento', 1000, 'Afterwork', 'deseo'),
  ('2026-09-10'::date, 'Restauración', 1094, 'Burger King', 'deseo'),
  ('2026-09-11'::date, 'Supermercado', 4240, 'Compra Mercadona', 'necesidad'),
  ('2026-09-12'::date, 'Supermercado', 1044, 'Pescadería', 'necesidad'),
  ('2026-09-14'::date, 'Suscripciones y Software', 611, 'OpenRouter', 'deseo'),
  ('2026-09-15'::date, 'Restauración', 340, 'Café ICADE', 'deseo'),
  ('2026-09-16'::date, 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-17'::date, 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-17'::date, 'Supermercado', 371, 'Compra Día', 'necesidad'),
  ('2026-09-18'::date, 'Restauración', 370, 'Cerveza', 'deseo'),
  ('2026-09-18'::date, 'Restauración', 1349, 'Burger King', 'deseo'),
  ('2026-09-18'::date, 'Suscripciones y Software', 350, 'Spotify', 'fijo'),
  ('2026-09-19'::date, 'Facturas y Suministros', 746, 'Factura Luz', 'fijo'),
  ('2026-09-19'::date, 'Restauración', 580, 'Helado', 'deseo'),
  ('2026-09-19'::date, 'Restauración', 1950, 'Comida Granada', 'deseo'),
  ('2026-09-19'::date, 'Restauración', 2760, 'Sitarilla Granada', 'deseo'),
  ('2026-09-20'::date, 'Restauración', 650, 'Kebab Marchica', 'deseo'),
  ('2026-09-20'::date, 'Restauración', 670, 'Tapas Carmela', 'deseo'),
  ('2026-09-21'::date, 'Restauración', 140, 'Café ICADE', 'deseo'),
  ('2026-09-21'::date, 'Restauración', 920, 'Menú ICADE', 'necesidad'),
  ('2026-09-21'::date, 'Supermercado', 2654, 'Compra Día', 'necesidad'),
  ('2026-09-22'::date, 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-23'::date, 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-23'::date, 'Suscripciones y Software', 499, 'Amazon Prime', 'fijo'),
  ('2026-09-23'::date, 'Transporte', 2301, 'BlaBlaCar Málaga Madrid', 'deseo'),
  ('2026-09-23'::date, 'Transporte', 3959, 'Avión Madrid Málaga', 'deseo'),
  ('2026-09-24'::date, 'Restauración', 440, 'Bocadillo ICADE', 'deseo'),
  ('2026-09-25'::date, 'Regalos y Compromisos', 1948, 'Regalo Jesús', 'deseo'),
  ('2026-09-25'::date, 'Restauración', 480, 'Desayuno ENRO', 'deseo'),
  ('2026-09-25'::date, 'Restauración', 1200, 'Cena Bar Manolo', 'deseo'),
  ('2026-09-25'::date, 'Servicios y Cuidados', 720, 'Tintorería', 'necesidad'),
  ('2026-09-25'::date, 'Suscripciones y Software', 250, 'Uber One', 'deseo'),
  ('2026-09-26'::date, 'Hogar y Compras', 125, 'Aceitera Chino', 'necesidad'),
  ('2026-09-26'::date, 'Supermercado', 260, 'Carnicería Lomo', 'necesidad'),
  ('2026-09-26'::date, 'Supermercado', 395, 'Suavizante PrimaPrix', 'necesidad'),
  ('2026-09-26'::date, 'Supermercado', 2604, 'Compra Mercadona', 'necesidad'),
  ('2026-09-26'::date, 'Transporte', 3390, 'Trenes Valladolid', 'deseo'),
  ('2026-09-28'::date, 'Restauración', 170, 'Café ICADE', 'deseo'),
  ('2026-09-29'::date, 'Facturas y Suministros', 750, 'Wifi', 'fijo'),
  ('2026-09-29'::date, 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-09-30'::date, 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-09-30'::date, 'Suscripciones y Software', 1394, 'Splice', 'deseo'),
  ('2026-09-30'::date, 'Transporte', 1000, 'Abono Joven Metro', 'necesidad'),
  ('2026-09-30'::date, 'Transporte', 8620, '10 Viajes Salamanca Madrid', 'deseo'),
  ('2026-10-01'::date, 'Restauración', 945, 'Cena KFC', 'deseo'),
  ('2026-10-01'::date, 'Vivienda', 63500, 'Alquiler', 'fijo'),
  ('2026-10-02'::date, 'Regalos y Compromisos', 2500, 'Regalo Promociones MS', 'deseo'),
  ('2026-10-02'::date, 'Restauración', 455, 'Desayuno ICADE', 'deseo'),
  ('2026-10-03'::date, 'Ocio y Entretenimiento', 2420, 'Fiesta Salamanca', 'deseo'),
  ('2026-10-04'::date, 'Restauración', 909, 'Rosquillas Ledesma', 'deseo'),
  ('2026-10-04'::date, 'Supermercado', 1072, 'Compra Día', 'necesidad'),
  ('2026-10-05'::date, 'Ocio y Entretenimiento', 195, 'Juego Steam', 'deseo'),
  ('2026-10-05'::date, 'Restauración', 120, 'Café ICADE', 'deseo'),
  ('2026-10-07'::date, 'Suscripciones y Software', 549, 'Google AI Pro', 'deseo'),
  ('2026-10-10'::date, 'Restauración', 360, 'Merienda Tarifa', 'deseo'),
  ('2026-10-11'::date, 'Restauración', 700, 'Cena Sushi', 'deseo'),
  ('2026-10-12'::date, 'Transporte', 2801, 'Tren Madrid Málaga 2 dic', 'deseo'),
  ('2026-10-12'::date, 'Transporte', 3773, 'Tren Málaga Madrid 8 dic', 'deseo'),
  ('2026-10-13'::date, 'Supermercado', 1768, 'Compra Carrefour', 'necesidad'),
  ('2026-10-13'::date, 'Supermercado', 3513, 'Compra Mercadona', 'necesidad'),
  ('2026-10-14'::date, 'Supermercado', 249, 'Gel de Baño', 'necesidad'),
  ('2026-10-14'::date, 'Transporte', 1699, 'Tren Madrid Malaga 28 oct', 'deseo'),
  ('2026-10-14'::date, 'Transporte', 3349, 'Blabla Malaga Madrid 2 nov', 'deseo'),
  ('2026-10-16'::date, 'Facturas y Suministros', 1564, 'Gas Agosto y Septiembre', 'fijo'),
  ('2026-10-16'::date, 'Ocio y Entretenimiento', 482, 'Juego Steam', 'deseo'),
  ('2026-10-16'::date, 'Restauración', 2900, 'Cena Restaurante Cazorla', 'deseo'),
  ('2026-10-17'::date, 'Restauración', 1720, 'Cena Drunken Duck', 'deseo'),
  ('2026-10-17'::date, 'Supermercado', 1150, 'Compra PrimaPrix', 'necesidad'),
  ('2026-10-17'::date, 'Supermercado', 2199, 'Compra Mercadona', 'necesidad'),
  ('2026-10-17'::date, 'Transporte', 100, 'Bicimad', 'necesidad'),
  ('2026-10-18'::date, 'Facturas y Suministros', 2662, 'Factura Luz', 'fijo'),
  ('2026-10-18'::date, 'Restauración', 1300, 'Cena Tapeo', 'deseo'),
  ('2026-10-18'::date, 'Restauración', 2210, 'Comida Ramen', 'deseo'),
  ('2026-10-20'::date, 'Suscripciones y Software', 1000, 'Server Minecraft', 'deseo'),
  ('2026-10-21'::date, 'Restauración', 280, 'Montadito Tortilla', 'deseo'),
  ('2026-10-22'::date, 'Facturas y Suministros', 356, 'Factura Luz Fin Octopus', 'fijo'),
  ('2026-10-22'::date, 'Supermercado', 720, 'Fruteria', 'necesidad'),
  ('2026-10-22'::date, 'Suscripciones y Software', 499, 'Amazon Prime', 'fijo'),
  ('2026-10-24'::date, 'Restauración', 750, 'McDonalds', 'deseo'),
  ('2026-10-24'::date, 'Restauración', 2640, 'Cena Salamanca', 'deseo'),
  ('2026-10-25'::date, 'Hogar y Compras', 888, 'Pedido Shein', 'deseo'),
  ('2026-10-25'::date, 'Regalos y Compromisos', 1000, 'Regalo Isabel', 'deseo'),
  ('2026-10-25'::date, 'Regalos y Compromisos', 1103, 'Regalo Irene', 'deseo'),
  ('2026-10-25'::date, 'Restauración', 1300, 'Kebab', 'deseo'),
  ('2026-10-27'::date, 'Restauración', 440, 'Galleta Postre', 'deseo'),
  ('2026-10-27'::date, 'Restauración', 1060, 'Tiki Tako', 'deseo'),
  ('2026-10-28'::date, 'Suscripciones y Software', 1800, 'Claude Pro', 'deseo'),
  ('2026-10-28'::date, 'Transporte', 4041, 'Avion Madrid Malaga 3 dic', 'deseo'),
  ('2026-10-28'::date, 'Transporte', 9453, 'Avion Madrid Malaga 29oct', 'deseo'),
  ('2026-10-31'::date, 'Servicios y Cuidados', 1200, 'Peluquería', 'necesidad'),
  ('2026-10-31'::date, 'Supermercado', 3800, 'Carnicería Barbacoa', 'deseo')
) as v(fecha, categoria, centimos, descripcion, tipo_gasto)
join public.categorias c on c.nombre = v.categoria and c.tipo = 'gasto'
where m.tipo = 'gasto'
  and m.categoria_id = c.id
  and m.user_id = c.user_id
  and m.fecha = v.fecha
  and m.importe_centimos = v.centimos
  and m.descripcion is not distinct from v.descripcion
  and m.tipo_gasto is null;

do $$
begin
  if (select count(*) from public.movimientos
      where tipo = 'gasto' and tipo_gasto is not null and fecha between '2026-08-30' and '2026-11-01') < 113 then
    raise exception 'Faltan gastos por clasificar: revisa que el import se ejecutó entero';
  end if;
end $$;

commit;
