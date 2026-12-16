console.log("please run tsc in terminal before you generate html");
const fs = require("fs");
const crypto = require("crypto");
const { minify } = require("terser");
const htmlterser= require('html-minifier-terser');
const htmlminify = htmlterser.minify

const htmlconfig = {
  removeComments:true,
  minifyCSS:true
}
const mailTtlMinutes = Number.parseInt(fs.readFileSync('html/cfg-mail-ttl.html').toString(), 10);
const mailTtlDisplay = Number.isFinite(mailTtlMinutes) ? String(mailTtlMinutes) : '10';
const minifyConfig = {
  compress: {
    drop_console: true,
    pure_funcs: ["console.log"],
    global_defs:{
      "_CURRENT_":(new Date).toISOString(),
      "MINZER0":parseInt(fs.readFileSync('html/cfg-pow.html').toString()),
      "MINZER0_Add":parseInt(fs.readFileSync('html/cfg-pow-add.html').toString()),
      "MINZER0_CreateEmail":parseInt(fs.readFileSync('html/cfg-pow-createmail.html').toString()),
      "MINZER0_MailTTL":mailTtlMinutes
      
  }
    
  },
  format: {
    max_line_len: 150,
  },
};

(async function () {
    const htmldis = 'dis/html'
  fs.rmSync(htmldis, { recursive: true, force: true });
  fs.mkdirSync(htmldis )
   
  var arr = fs.readdirSync("./html");
  console.log(arr)
  
  const suffix = "-template.html";
 

  let innerCss  = fs.readFileSync('./html/innercss.css').toString()
  innerCss = `
  <style>
  ${innerCss}
  </style>`
  arr.forEach(async (filename) => {
    if (
      filename.length > suffix.length &&
      filename.substring(filename.length - suffix.length) == suffix
    ) {
      var jsname = filename.substring(0, filename.length - suffix.length);
      console.log(jsname);
      var tmp = fs.readFileSync("./html/" + filename).toString();
      tmp = tmp.replace(/__MAIL_TTL_MINUTES__/g, mailTtlDisplay);

      var pageCss = innerCss
      if (jsname === "postdetail") {
        pageCss = `
  <style>
  ${fs.readFileSync('./html/innercss-post.css').toString()}
  </style>`
      }
      tmp = tmp.replace("</head>",`${pageCss}\n</head>`)

      tmp = await htmlminify(tmp, htmlconfig);

      var js
      if(fs.existsSync(`./dis/${jsname}.js`)){
         js = fs.readFileSync(`./dis/${jsname}.js`).toString();
      }else{
        js = ''
      }
      const genSignJs = fs.existsSync('./dis/genSign.js')
        ? fs.readFileSync('./dis/genSign.js').toString()
        : '';
      js = genSignJs + '\n' + js;
      

      if(process.argv[2] == 'DEBUG'){
        const debugConfig = {
          compress: {
            drop_console: false,
            pure_funcs: [],
            global_defs: minifyConfig.compress.global_defs,
            sequences: false,
            reduce_vars: false,
            collapse_vars: false,
            dead_code: false,
            evaluate: false,
            passes: 1,
          },
          mangle: false,
          format: {
            beautify: true,
            indent_level: 2,
          },
        };
        js = (await minify(js, debugConfig)).code;
      }else{
        js = (await minify(js, minifyConfig)).code;
      }
      
      const jsHash = crypto.createHash('sha256').update(js).digest('hex').substring(0, 16);
      const buildTime = new Date().toISOString();
      var html2 = tmp.replace("__JS__", `/* js:${jsHash} t:${buildTime} */\n(function(){${js}})()`);
      if (jsname !== "postdetail" && html2.indexOf("</body>") !== -1 && html2.indexOf("data-txto-ui") === -1) {
        var ui = fs.readFileSync("./html/ui.js").toString();
        html2 = html2.replace("</body>", `<script data-txto-ui>\n${ui}\n</script>\n</body>`);
      }
      fs.writeFileSync(`./${htmldis}/${jsname}.html`, html2);
    }else if(filename.length > '5' && filename.substring(filename.length - 5,filename.length) == '.html'){
      var copied = fs.readFileSync("./html/" + filename).toString();
      if (!filename.startsWith("cfg-") && copied.indexOf("</head>") !== -1) {
        copied = copied.replace("</head>", `${innerCss}\n</head>`);
        if (copied.indexOf("</body>") !== -1 && copied.indexOf("data-txto-ui") === -1) {
          var ui = fs.readFileSync("./html/ui.js").toString();
          copied = copied.replace("</body>", `<script data-txto-ui>\n${ui}\n</script>\n</body>`);
        }
      }
      fs.writeFileSync(`./${htmldis}/${filename}`, copied);
    }
  });
})();
