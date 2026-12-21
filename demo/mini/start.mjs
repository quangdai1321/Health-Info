import {createServer} from "node:http";
import {readFileSync, mkdirSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {clinic, Failure} from "./store.mjs";
import engine from "./engine.cjs";

const assets = new Map([["/","text/html"],["/app.js","text/javascript"],["/app.css","text/css"],["/transfer.js","text/javascript"]]
  .map(([path,type]) => [path,{type,content:readFileSync(new URL(path === "/" ? "./index.html" : "."+path,import.meta.url))}]));
const headers = {
  "Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff",
  "X-Frame-Options":"DENY",
  "Referrer-Policy":"no-referrer",
  "Permissions-Policy":"microphone=(), camera=(), geolocation=(), display-capture=()",
  "Cross-Origin-Opener-Policy":"same-origin",
  "Cross-Origin-Resource-Policy":"same-origin",
  "Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
export function station(file) {
  const store = clinic(file,engine);
  const server = createServer({requestTimeout:10000,headersTimeout:5000},async (req,res) => {
    function respond(status,body,type="application/json") {
      res.writeHead(status,{...headers,"Content-Type":type+"; charset=utf-8"});
      res.end(Buffer.isBuffer(body) ? body : JSON.stringify(body));
    }
    const host = "127.0.0.1:"+server.address().port;
    const denied = () => respond(403,{error:"Nguồn truy cập chưa được cấp quyền."});
    if (req.headers.host !== host) return denied();
    if (req.method === "GET" && assets.has(req.url)) {
      const asset = assets.get(req.url);
      return respond(200,asset.content,asset.type);
    }
    if (req.method !== "POST" || req.url !== "/api" || req.headers.origin !== "http://"+host ||
        req.headers["content-type"] !== "application/json" || req.headers["sec-fetch-site"] &&
        req.headers["sec-fetch-site"] !== "same-origin") return denied();
    const size = Number(req.headers["content-length"]);
    if (!Number.isInteger(size) || size < 1 || size > 65536 || req.headers["transfer-encoding"]) {
      return respond(413,{error:"Kích thước yêu cầu không hợp lệ."});
    }
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
      catch { throw new Failure(400,"Không đọc được yêu cầu."); }
      const auth = req.headers.authorization || "";
      const result = store.run(body,auth.startsWith("Bearer ") ? auth.slice(7) : "");
      respond(200,result);
    } catch (error) {
      if (error instanceof Failure) respond(error.status,{error:error.message});
      else respond(500,{error:"Không thể hoàn tất. Kiểm tra kho và khởi động lại dịch vụ."});
    }
  });
  const timer = setInterval(() => {
    try { store.tick(); }
    catch { server.close(); }
  },5000);
  timer.unref();
  server.once("close",() => { clearInterval(timer); store.close(); });
  return {server,bootstrap:store.bootstrap};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = join(process.env.LOCALAPPDATA || homedir(),".healthinfo-mini-v1");
  mkdirSync(directory,{recursive:true,mode:0o700});
  const {server,bootstrap} = station(join(directory,"mini.sqlite"));
  server.on("error",() => {
    console.error("Không mở được dịch vụ. Kiểm tra cổng 8174 và chỉ chạy một bản.");
    process.exitCode = 1;
  });
  server.listen(8174,"127.0.0.1",() => {
    console.log("HealthInfo Mini 4.6 · Chỉ dùng dữ liệu giả lập. Mở http://127.0.0.1:8174/");
    if (bootstrap()) console.log("Mã tạo kho một lần · Giữ riêng tư · "+bootstrap());
    else console.log("Đăng nhập QTV để mở kho.");
    console.log("Nhấn Ctrl+C để dừng và khóa kho.");
  });
}
