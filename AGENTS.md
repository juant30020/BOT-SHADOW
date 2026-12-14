
# BOT-SHADOW — REGLAS DEL PROYECTO

## Objetivo
Mantener todas las funciones originales de BotStickers y añadir LA PURGA como módulo independiente.

## Plataforma
- El destino de ejecución es Android mediante Termux.
- Node.js y Baileys.
- No depender de Windows, Ubuntu, Docker ni VPS.
- Windows se utiliza únicamente para desarrollar y probar.

## Reglas obligatorias
1. Analiza el código existente antes de modificarlo.
2. No reescribas archivos completos cuando puedas hacer cambios pequeños.
3. Conserva todos los comandos y plugins originales.
4. No cambies el sistema de autenticación sin necesidad.
5. No migres CommonJS a ESM sin una justificación técnica.
6. No elimines dependencias originales sin comprobar su uso.
7. No elimines ni sobrescribas archivos de LA PURGA.
8. No borres sesiones de WhatsApp ni bases de datos.
9. No ejecutes git reset --hard, git clean -fd, git pull ni git push.
10. Nunca modifiques los repositorios remotos.
11. No subas credenciales, sesiones ni información privada.
12. Antes de agregar dependencias, comprueba su compatibilidad con Termux y Android ARM64.
13. Ejecuta las pruebas después de cada modificación importante.
14. Si una prueba falla, investiga y corrige antes de continuar.
15. No declares que una prueba funciona si no la ejecutaste.

## Sistema de actualizaciones
- Preservar las actualizaciones originales de BotStickers.
- Proteger todos los módulos personalizados de LA PURGA.
- Detectar conflictos antes de actualizar.
- Realizar copias de seguridad.
- No sobrescribir modificaciones personalizadas.
- Cancelar actualizaciones inseguras.

## Desarrollo
Trabajar en la rama feature/la-purga.
Mantener cambios pequeños, organizados y verificables.
No hacer commits ni subir cambios sin autorización.

## Termux
Todo debe poder instalarse y funcionar en Android mediante Termux.
