if [ "$VERCEL_ENV" != "production" ]; then
  exit 0
fi

git diff --quiet HEAD^ HEAD
if [ $? -eq 0 ]; then
  exit 0
fi

exit 1