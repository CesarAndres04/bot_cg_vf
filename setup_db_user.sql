-- Script para crear usuario y base de datos para el bot

-- Crear base de datos si no existe
CREATE DATABASE IF NOT EXISTS ferreteria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Crear usuario (cambia 'botuser' y 'botpassword' si lo deseas)
CREATE USER IF NOT EXISTS 'botuser'@'localhost' IDENTIFIED BY 'botpassword123';

-- Otorgar permisos
GRANT ALL PRIVILEGES ON ferreteria.* TO 'botuser'@'localhost';
FLUSH PRIVILEGES;

-- Usar la base de datos
USE ferreteria;

SHOW TABLES;
