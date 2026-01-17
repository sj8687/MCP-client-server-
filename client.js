import {config} from "dotenv";
import readLine from "readline/promises";
import {GoogleGenAI} from "@google/genai";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {SSEClientTransport} from "@modelcontextprotocol/sdk/client/sse.js";

config();
let tools = []


const ai = new GoogleGenAI({ });
const mcpClient = new Client({
    name: "example-client",
    version: "1.0.0"
})

const chatHistory = [];
const rl = readLine.createInterface({
    input: process.stdin,
    output: process.stdout,
});


mcpClient.connect(new SSEClientTransport(new URL('http://localhost:3001/sse')))
.then(async () => {
    console.log("connected to mcp server");
     const { tools: mcpTools } = await mcpClient.listTools();

     tools = mcpTools.map(tool => {
        return {
            name: tool.name,
            description: tool.description,
            parameters: {
                type: tool.inputSchema.type,
                properties: tool.inputSchema.properties,
                required: tool.inputSchema.required
            }
        }
    })

   chatLoop();
//    console.log("hii there",tools);
   
    
})


async function chatLoop(toolCall){

    if (toolCall) {


         chatHistory.push({
            role: "model",
            parts: [
                {
                    text: `calling tool ${toolCall.name}`,
                    type: "text"
                }
            ]
        })


      const toolResult = await mcpClient.callTool({
            name: toolCall.name,
            arguments: toolCall.args
        })


        chatHistory.push({
            role: "user",
            parts: [
                {
                    text: "tools result is: " + toolResult.content[0].text,
                    type: "text"
                }
            ]
        })

        console.log("reult---",toolResult);
        
    } else {

    const question = await rl.question('U: ');
    console.log(question);
    

    chatHistory.push({
        role: "user",
        parts: [
            {
                text: question,
                type: "text"
            }
        ]
    })

}

     const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: chatHistory,
        config: {
            tools: [
                {
                    functionDeclarations: tools
                }
            ]
        }
    })

    const functionCall = response.candidates[0].content.parts[0].functionCall
    const responseText = response.candidates[0].content.parts[0].text

    console.log("fun call-------",functionCall);
    
    if (functionCall) {
        return chatLoop(functionCall)
    }
    
    chatHistory.push({
        role: "model",
        parts: [
            {
                text: responseText,
                type: "text"

            }
        ]
    })

    console.log(`${responseText}`);

    chatLoop();
    
}

