import express from "express";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {SSEServerTransport} from "@modelcontextprotocol/sdk/server/sse.js";
import { createPost } from "./mcp-tool.js";
import {z} from 'zod'

const server = new McpServer({
    name: "example-server",
    version: "1.0.0"
})

const app = express();


server.tool(
    "addTwoNumbers",
    "Add two numberss",
    {
        a:z.number(),
        b:z.number()
    },
    async (arg) => {
        const {a,b} = arg;
        return { content: [
           {
                type: "text",
                text: `the sum of ${a} and ${b} is ${a + b}`
            }
        ]
    }
    }
)

server.tool("createPost","create a post on X",{
    status: z.string()
},async (arg) => {
    const {status} = arg;
    return createPost(status)
})

const transports = {};

app.get("/sse", async (req, res) => {
    const transport = new SSEServerTransport('/messages',res);
    transports[ transport.sessionId ] = transport;
    res.on("close", () => {
        delete transports[ transport.sessionId ];
    });
    await server.connect(transport)
});

app.post("/messages", async (req, res) => {
    const sessionId = req.query.sessionId;
    const transport = transports[ sessionId ];
    if (transport) {
        await transport.handlePostMessage(req, res);
    } else {
        res.status(400).send('no transport found for sessionId');
    }
})


app.listen(3001, ()=>{
    console.log("sun kuch thik hai bhai server mai tu kaisa hai bsdk");
    
})