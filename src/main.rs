use std::{fs, io::Read, path::Path};
fn main() {
    let path = "target/drawio/32.8.8.war";
    let out = Path::new("dist");
    let mut war = zip::ZipArchive::new(fs::File::open(path).unwrap()).unwrap();
    let mut index = Vec::new();
    let mut bundle = include_bytes!("../Drawio-Apache-2.0.txt").to_vec();
    index.push(format!("(\"LICENSE\",\"text/plain\",0,{})", bundle.len()));
    for i in 0..war.len() {
        let mut entry = war.by_index(i).unwrap();
        let name = entry.name().to_owned();
        if entry.is_dir() || entry.enclosed_name().is_none() {
            continue;
        }
        let dir = name.split('/').next().unwrap();
        if !matches!(
            dir,
            "index.html"
                | "js"
                | "images"
                | "img"
                | "styles"
                | "mxgraph"
                | "resources"
                | "stencils"
                | "shapes"
                | "math4"
                | "favicon.ico"
        ) || name.starts_with("js/viewer")
            || name.starts_with("js/integrate")
        {
            continue;
        }
        let mime = match name.rsplit('.').next().unwrap() {
            "LICENSE" => "text/plain",
            "html" if name == "index.html" => "text/html; charset=utf-8",
            "js" => "application/javascript",
            "css" => "text/css",
            "svg" => "image/svg+xml",
            "gif" => "image/gif",
            "png" => "image/png",
            "jpg" | "jpeg" => "image/jpeg",
            "ico" => "image/x-icon",
            "xml" => "application/xml",
            "json" => "application/json",
            "txt" | "properties" => "text/plain; charset=utf-8",
            "woff" => "font/woff",
            "woff2" => "font/woff2",
            "ttf" => "font/ttf",
            _ => continue,
        };
        let start = bundle.len();
        entry.read_to_end(&mut bundle).unwrap();
        index.push(format!("({name:?},{mime:?},{start},{})", bundle.len()));
    }
    index.sort();
    fs::write(out.join("drawio.bin"), bundle).unwrap();
    fs::write(
        out.join("drawio_index.rs"),
        format!("&[{}]", index.join(",\n")),
    )
    .unwrap();
}
