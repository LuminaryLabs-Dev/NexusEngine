    private byte[] dispatch(String op,byte[] bytes) throws Exception {
        if(op.startsWith("pixels/")){raster.upload(op,bytes);return null;}
        String payload = new String(bytes,StandardCharsets.UTF_8);
        switch (op) {
            case "budget": return budget.getBytes(StandardCharsets.UTF_8);
            case "surface": return ("["+width+","+height+","+getResources().getDisplayMetrics().density+"]").getBytes(StandardCharsets.UTF_8);
            case "storage": return storage.perform(payload);
            case "panels": panels.drawCommands(payload);return null;
            case "raster": return raster.execute(payload);
            case "bitmap": panels.present(raster.frame(Integer.parseInt(payload)));return null;
            default: throw new UnsupportedOperationException(op);
        }
    }
