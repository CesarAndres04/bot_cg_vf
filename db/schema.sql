-- Esquema MySQL para chatbot ferretería (tablas básicas)
CREATE DATABASE IF NOT EXISTS ferreteria;
USE ferreteria;

-- Usuarios (clientes)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150),
  phone VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Productos
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  sku VARCHAR(100),
  stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pedidos (orders)
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  total DECIMAL(12,2),
  status VARCHAR(50) DEFAULT 'pending',
  address TEXT,
  phone VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Order items
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT DEFAULT 1,
  unit_price DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Cotizaciones (quotes)
CREATE TABLE IF NOT EXISTS quotes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  items JSON,
  total DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Interacciones (historial conversacional)
CREATE TABLE IF NOT EXISTS interactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  sender_psid VARCHAR(200),
  message TEXT,
  response TEXT,
  intent VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- FAQs table para contenido semántico (opcional)
CREATE TABLE IF NOT EXISTS faqs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question TEXT,
  answer TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed: productos de ejemplo
INSERT INTO products (name, description, price, sku, stock) VALUES
('Cemento Portland Tipo I (Bolsa 42.5 kg)', 'Cemento de alta resistencia ideal para estructuras, muros y pisos.', 28.50, 'CEM-001', 120),
('Fierro Corrugado 1/2\" x 9 m', 'Varilla de acero corrugado para refuerzo de concreto en obras de construcción.', 32.00, 'FER-001', 200),
('Clavo de acero 2” (caja x 1 kg)', 'Clavos galvanizados para carpintería y estructuras livianas.', 9.90, 'CLV-002', 150),
('Pintura Látex Blanca 1 galón', 'Pintura de acabado mate para interiores, de fácil aplicación y secado rápido.', 45.00, 'PTA-001', 60),
('Brocha de 2” de cerda sintética', 'Brocha económica y duradera, ideal para pintura en muros y superficies lisas.', 8.50, 'BRU-002', 80),
('Taladro Percutor 1/2” 710W (Truper)', 'Taladro eléctrico de doble función con mango auxiliar.', 189.00, 'TAL-001', 25),
('Cinta Métrica de 5 metros', 'Cinta de acero retráctil con gancho imantado y carcasa ergonómica.', 17.00, 'CTR-005', 100),
('Llave Stillson 14” (ajustable)', 'Llave ajustable para tuberías metálicas, de cuerpo robusto y dientes templados.', 46.00, 'LLV-014', 40),
('Guantes de Seguridad de Nitrilo (par)', 'Guantes resistentes a cortes y productos químicos, ideales para trabajos industriales.', 11.50, 'GUA-001', 300),
('Foco LED 12W rosca E27 (luz fría)', 'Foco LED de bajo consumo y larga duración.', 7.90, 'FOC-012', 500);

-- Seed: FAQs
INSERT INTO faqs (question, answer) VALUES
('¿Qué es el fierro corrugado y para qué se utiliza en construcción?', 'El fierro corrugado es una varilla de acero con relieves en su superficie que mejora la adherencia al concreto. Se usa como refuerzo estructural en columnas, vigas y losas.'),
('¿Cuál es el horario de atención?', 'Atendemos de lunes a sábado entre 8:00 a.m. y 6:00 p.m.'),
('¿La ferretería ofrece servicio de entrega a domicilio?', 'Sí, ofrecemos servicio de entrega a domicilio.'),
('¿Qué métodos de pago aceptan?', 'Aceptamos transferencias, Yape y Plin.');