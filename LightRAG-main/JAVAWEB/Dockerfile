FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/node:24-slim
WORKDIR /app
COPY ./ /app
RUN npm install pm2 -g --registry=https://registry.npmmirror.com && \
    npm install --registry=https://registry.npmmirror.com

CMD [ "pm2-runtime", "start", "main.js", "--name", "my-api" ]




