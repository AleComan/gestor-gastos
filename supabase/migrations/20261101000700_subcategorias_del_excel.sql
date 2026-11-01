-- Crea las subcategorías del Excel y las asigna a los 113 gastos ya importados.
-- Requiere 20261101000600_subcategorias.sql. Se puede repetir sin efecto.

begin;

insert into public.subcategorias (user_id, categoria_id, nombre)
select c.user_id, c.id, v.nombre
from (values
  ('Facturas y Suministros', 'Electricidad'),
  ('Facturas y Suministros', 'Gas'),
  ('Facturas y Suministros', 'Internet y Telefonía'),
  ('Hogar y Compras', 'Bazar y Menaje'),
  ('Hogar y Compras', 'Ropa y Moda'),
  ('Ocio y Entretenimiento', 'Salidas y Bares'),
  ('Ocio y Entretenimiento', 'Videojuegos'),
  ('Regalos y Compromisos', 'Regalos y Celebraciones'),
  ('Restauración', 'Bares y Tapas'),
  ('Restauración', 'Cafés y Desayunos'),
  ('Restauración', 'Comer fuera'),
  ('Restauración', 'Comida rápida'),
  ('Restauración', 'Comidas diarias'),
  ('Restauración', 'Menú universitario'),
  ('Restauración', 'Snacks y Postres'),
  ('Servicios y Cuidados', 'Peluquería'),
  ('Servicios y Cuidados', 'Tintorería y Cuidado textil'),
  ('Supermercado', 'Alimentación'),
  ('Supermercado', 'Alimentación fresca'),
  ('Supermercado', 'Bebidas y Snacks'),
  ('Supermercado', 'Higiene personal'),
  ('Supermercado', 'Limpieza y Hogar'),
  ('Suscripciones y Software', 'Comida a Domicilio'),
  ('Suscripciones y Software', 'Envíos y Streaming'),
  ('Suscripciones y Software', 'Hosting y Servidores'),
  ('Suscripciones y Software', 'Software e IA'),
  ('Suscripciones y Software', 'Software y Música'),
  ('Suscripciones y Software', 'Streaming de audio'),
  ('Transporte', 'Transporte público'),
  ('Transporte', 'VTC y Taxi'),
  ('Vivienda', 'Alquiler')
) as v(categoria, nombre)
join public.categorias c on c.nombre = v.categoria and c.tipo = 'gasto'
on conflict (categoria_id, nombre) do nothing;

update public.movimientos m
set subcategoria_id = s.id
from (values
  ('2026-08-30'::date, 'Supermercado', 1008, 'Caja Cervezas', 'Bebidas y Snacks'),
  ('2026-08-31'::date, 'Hogar y Compras', 2505, 'Compra Chino', 'Bazar y Menaje'),
  ('2026-08-31'::date, 'Supermercado', 7104, 'Compra Día', 'Alimentación'),
  ('2026-08-31'::date, 'Suscripciones y Software', 1360, 'Splice', 'Software y Música'),
  ('2026-09-01'::date, 'Transporte', 1000, 'Abono Joven Metro', 'Transporte público'),
  ('2026-09-01'::date, 'Vivienda', 63500, 'Alquiler', 'Alquiler'),
  ('2026-09-02'::date, 'Restauración', 165, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-02'::date, 'Restauración', 1000, 'Cena Tortilla', 'Comer fuera'),
  ('2026-09-02'::date, 'Supermercado', 185, 'Papel Cocina', 'Limpieza y Hogar'),
  ('2026-09-03'::date, 'Restauración', 140, 'Cafe ICADE', 'Cafés y Desayunos'),
  ('2026-09-03'::date, 'Restauración', 165, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-04'::date, 'Facturas y Suministros', 750, 'Wifi', 'Internet y Telefonía'),
  ('2026-09-04'::date, 'Restauración', 165, 'Cafe ICADE', 'Cafés y Desayunos'),
  ('2026-09-04'::date, 'Restauración', 1000, 'Cena Sirio', 'Comer fuera'),
  ('2026-09-05'::date, 'Restauración', 1100, 'Tiki Taco', 'Comer fuera'),
  ('2026-09-06'::date, 'Ocio y Entretenimiento', 600, 'Roblox', 'Videojuegos'),
  ('2026-09-06'::date, 'Supermercado', 2718, 'Compra Día', 'Alimentación'),
  ('2026-09-07'::date, 'Supermercado', 612, 'Compra Día', 'Alimentación'),
  ('2026-09-09'::date, 'Transporte', 350, 'Uber', 'VTC y Taxi'),
  ('2026-09-10'::date, 'Ocio y Entretenimiento', 1000, 'Afterwork', 'Salidas y Bares'),
  ('2026-09-10'::date, 'Restauración', 1094, 'Burger King', 'Comida rápida'),
  ('2026-09-11'::date, 'Supermercado', 4240, 'Compra Mercadona', 'Alimentación'),
  ('2026-09-12'::date, 'Supermercado', 1044, 'Pescadería', 'Alimentación fresca'),
  ('2026-09-14'::date, 'Suscripciones y Software', 611, 'OpenRouter', 'Software e IA'),
  ('2026-09-15'::date, 'Restauración', 340, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-16'::date, 'Restauración', 170, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-17'::date, 'Restauración', 170, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-17'::date, 'Supermercado', 371, 'Compra Día', 'Alimentación'),
  ('2026-09-18'::date, 'Restauración', 370, 'Cerveza', 'Bares y Tapas'),
  ('2026-09-18'::date, 'Restauración', 1349, 'Burger King', 'Comida rápida'),
  ('2026-09-18'::date, 'Suscripciones y Software', 350, 'Spotify', 'Streaming de audio'),
  ('2026-09-19'::date, 'Facturas y Suministros', 746, 'Factura Luz', 'Electricidad'),
  ('2026-09-19'::date, 'Restauración', 580, 'Helado', 'Snacks y Postres'),
  ('2026-09-19'::date, 'Restauración', 1950, 'Comida Granada', 'Comer fuera'),
  ('2026-09-19'::date, 'Restauración', 2760, 'Sitarilla Granada', 'Comer fuera'),
  ('2026-09-20'::date, 'Restauración', 650, 'Kebab Marchica', 'Comida rápida'),
  ('2026-09-20'::date, 'Restauración', 670, 'Tapas Carmela', 'Bares y Tapas'),
  ('2026-09-21'::date, 'Restauración', 140, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-21'::date, 'Restauración', 920, 'Menú ICADE', 'Menú universitario'),
  ('2026-09-21'::date, 'Supermercado', 2654, 'Compra Día', 'Alimentación'),
  ('2026-09-22'::date, 'Restauración', 170, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-23'::date, 'Restauración', 170, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-23'::date, 'Suscripciones y Software', 499, 'Amazon Prime', 'Envíos y Streaming'),
  ('2026-09-23'::date, 'Transporte', 2301, 'BlaBlaCar Málaga Madrid', 'Transporte público'),
  ('2026-09-23'::date, 'Transporte', 3959, 'Avión Madrid Málaga', 'Transporte público'),
  ('2026-09-24'::date, 'Restauración', 440, 'Bocadillo ICADE', 'Comidas diarias'),
  ('2026-09-25'::date, 'Regalos y Compromisos', 1948, 'Regalo Jesús', 'Regalos y Celebraciones'),
  ('2026-09-25'::date, 'Restauración', 480, 'Desayuno ENRO', 'Cafés y Desayunos'),
  ('2026-09-25'::date, 'Restauración', 1200, 'Cena Bar Manolo', 'Comer fuera'),
  ('2026-09-25'::date, 'Servicios y Cuidados', 720, 'Tintorería', 'Tintorería y Cuidado textil'),
  ('2026-09-25'::date, 'Suscripciones y Software', 250, 'Uber One', 'Comida a Domicilio'),
  ('2026-09-26'::date, 'Hogar y Compras', 125, 'Aceitera Chino', 'Bazar y Menaje'),
  ('2026-09-26'::date, 'Supermercado', 260, 'Carnicería Lomo', 'Alimentación fresca'),
  ('2026-09-26'::date, 'Supermercado', 395, 'Suavizante PrimaPrix', 'Limpieza y Hogar'),
  ('2026-09-26'::date, 'Supermercado', 2604, 'Compra Mercadona', 'Alimentación'),
  ('2026-09-26'::date, 'Transporte', 3390, 'Trenes Valladolid', 'Transporte público'),
  ('2026-09-28'::date, 'Restauración', 170, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-29'::date, 'Facturas y Suministros', 750, 'Wifi', 'Internet y Telefonía'),
  ('2026-09-29'::date, 'Restauración', 120, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-30'::date, 'Restauración', 120, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-09-30'::date, 'Suscripciones y Software', 1394, 'Splice', 'Software y Música'),
  ('2026-09-30'::date, 'Transporte', 1000, 'Abono Joven Metro', 'Transporte público'),
  ('2026-09-30'::date, 'Transporte', 8620, '10 Viajes Salamanca Madrid', 'Transporte público'),
  ('2026-10-01'::date, 'Restauración', 945, 'Cena KFC', 'Comida rápida'),
  ('2026-10-01'::date, 'Vivienda', 63500, 'Alquiler', 'Alquiler'),
  ('2026-10-02'::date, 'Regalos y Compromisos', 2500, 'Regalo Promociones MS', 'Regalos y Celebraciones'),
  ('2026-10-02'::date, 'Restauración', 455, 'Desayuno ICADE', 'Cafés y Desayunos'),
  ('2026-10-03'::date, 'Ocio y Entretenimiento', 2420, 'Fiesta Salamanca', 'Salidas y Bares'),
  ('2026-10-04'::date, 'Restauración', 909, 'Rosquillas Ledesma', 'Snacks y Postres'),
  ('2026-10-04'::date, 'Supermercado', 1072, 'Compra Día', 'Alimentación'),
  ('2026-10-05'::date, 'Ocio y Entretenimiento', 195, 'Juego Steam', 'Videojuegos'),
  ('2026-10-05'::date, 'Restauración', 120, 'Café ICADE', 'Cafés y Desayunos'),
  ('2026-10-07'::date, 'Suscripciones y Software', 549, 'Google AI Pro', 'Software e IA'),
  ('2026-10-10'::date, 'Restauración', 360, 'Merienda Tarifa', 'Snacks y Postres'),
  ('2026-10-11'::date, 'Restauración', 700, 'Cena Sushi', 'Comer fuera'),
  ('2026-10-12'::date, 'Transporte', 2801, 'Tren Madrid Málaga 2 dic', 'Transporte público'),
  ('2026-10-12'::date, 'Transporte', 3773, 'Tren Málaga Madrid 8 dic', 'Transporte público'),
  ('2026-10-13'::date, 'Supermercado', 1768, 'Compra Carrefour', 'Alimentación'),
  ('2026-10-13'::date, 'Supermercado', 3513, 'Compra Mercadona', 'Alimentación'),
  ('2026-10-14'::date, 'Supermercado', 249, 'Gel de Baño', 'Higiene personal'),
  ('2026-10-14'::date, 'Transporte', 1699, 'Tren Madrid Malaga 28 oct', 'Transporte público'),
  ('2026-10-14'::date, 'Transporte', 3349, 'Blabla Malaga Madrid 2 nov', 'Transporte público'),
  ('2026-10-16'::date, 'Facturas y Suministros', 1564, 'Gas Agosto y Septiembre', 'Gas'),
  ('2026-10-16'::date, 'Ocio y Entretenimiento', 482, 'Juego Steam', 'Videojuegos'),
  ('2026-10-16'::date, 'Restauración', 2900, 'Cena Restaurante Cazorla', 'Comer fuera'),
  ('2026-10-17'::date, 'Restauración', 1720, 'Cena Drunken Duck', 'Comer fuera'),
  ('2026-10-17'::date, 'Supermercado', 1150, 'Compra PrimaPrix', 'Limpieza y Hogar'),
  ('2026-10-17'::date, 'Supermercado', 2199, 'Compra Mercadona', 'Alimentación'),
  ('2026-10-17'::date, 'Transporte', 100, 'Bicimad', 'Transporte público'),
  ('2026-10-18'::date, 'Facturas y Suministros', 2662, 'Factura Luz', 'Electricidad'),
  ('2026-10-18'::date, 'Restauración', 1300, 'Cena Tapeo', 'Bares y Tapas'),
  ('2026-10-18'::date, 'Restauración', 2210, 'Comida Ramen', 'Comer fuera'),
  ('2026-10-20'::date, 'Suscripciones y Software', 1000, 'Server Minecraft', 'Hosting y Servidores'),
  ('2026-10-21'::date, 'Restauración', 280, 'Montadito Tortilla', 'Comidas diarias'),
  ('2026-10-22'::date, 'Facturas y Suministros', 356, 'Factura Luz Fin Octopus', 'Electricidad'),
  ('2026-10-22'::date, 'Supermercado', 720, 'Fruteria', 'Alimentación fresca'),
  ('2026-10-22'::date, 'Suscripciones y Software', 499, 'Amazon Prime', 'Envíos y Streaming'),
  ('2026-10-24'::date, 'Restauración', 750, 'McDonalds', 'Comida rápida'),
  ('2026-10-24'::date, 'Restauración', 2640, 'Cena Salamanca', 'Comer fuera'),
  ('2026-10-25'::date, 'Hogar y Compras', 888, 'Pedido Shein', 'Ropa y Moda'),
  ('2026-10-25'::date, 'Regalos y Compromisos', 1000, 'Regalo Isabel', 'Regalos y Celebraciones'),
  ('2026-10-25'::date, 'Regalos y Compromisos', 1103, 'Regalo Irene', 'Regalos y Celebraciones'),
  ('2026-10-25'::date, 'Restauración', 1300, 'Kebab', 'Comida rápida'),
  ('2026-10-27'::date, 'Restauración', 440, 'Galleta Postre', 'Snacks y Postres'),
  ('2026-10-27'::date, 'Restauración', 1060, 'Tiki Tako', 'Comer fuera'),
  ('2026-10-28'::date, 'Suscripciones y Software', 1800, 'Claude Pro', 'Software e IA'),
  ('2026-10-28'::date, 'Transporte', 4041, 'Avion Madrid Malaga 3 dic', 'Transporte público'),
  ('2026-10-28'::date, 'Transporte', 9453, 'Avion Madrid Malaga 29oct', 'Transporte público'),
  ('2026-10-31'::date, 'Servicios y Cuidados', 1200, 'Peluquería', 'Peluquería'),
  ('2026-10-31'::date, 'Supermercado', 3800, 'Carnicería Barbacoa', 'Alimentación fresca')
) as v(fecha, categoria, centimos, descripcion, subcategoria)
join public.categorias c on c.nombre = v.categoria and c.tipo = 'gasto'
join public.subcategorias s on s.categoria_id = c.id and s.nombre = v.subcategoria
where m.tipo = 'gasto'
  and m.categoria_id = c.id
  and m.fecha = v.fecha
  and m.importe_centimos = v.centimos
  and m.descripcion is not distinct from v.descripcion
  and m.subcategoria_id is null;

do $$
begin
  if (select count(*) from public.movimientos
      where subcategoria_id is not null and fecha between '2026-08-30' and '2026-11-01') < 113 then
    raise exception 'Faltan gastos por asignar: revisa que el import se ejecutó entero';
  end if;
end $$;

commit;
