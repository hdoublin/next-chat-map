import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
  region: process.env.AWS_REGION as string,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
  },
});

export async function POST(req: Request): Promise<Response> {
  try {
    const formData = await req.formData();
    const directory = formData.get("directory") as string || "defaults"; // Fallback to default
    const file = formData.get("file") as File | null;

    if (!file) {
      throw new Error("No file found in the request");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const bucketName = process.env.AWS_S3_BUCKET_NAME as string;
    const awsRegion = process.env.AWS_REGION as String;
    const key = `${directory}/${Date.now()}-${file.name}`;

    const params = {
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    };

    await s3Client.send(new PutObjectCommand(params));

    const publicUrl = `https://${bucketName}.s3.${awsRegion}.amazonaws.com/${key}`;

    return new Response(
      JSON.stringify({ status: "ok", url: publicUrl }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error uploading file:", error);
    return new Response(
      JSON.stringify({ status: "error", message: (error as Error).message }),
      { status: 500 }
    );
  }
}
