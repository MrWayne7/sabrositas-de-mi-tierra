#!/bin/zsh
cd "$(dirname "$0")"
echo "Generando el sitio..."
python3 build.py || exit 1
git add -A
git commit -m "Actualizacion $(date '+%Y-%m-%d %H:%M')"
git push
cd public || exit 1
npx wrangler@latest pages deploy . --project-name=sabrositas-de-mi-tierra --commit-dirty=true
echo ""
echo "Listo. Ya puedes cerrar esta ventana."
